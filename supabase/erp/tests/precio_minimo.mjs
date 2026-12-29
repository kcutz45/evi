// =====================================================================
// precio_minimo.mjs — ni bajo el costo ni con tope hacia arriba
// PROPÓSITO: Probar 59_precio_minimo.sql: nadie vende bajo el costo, ni el
//            Dueño ni con autorización, y sí se cobra más que la lista.
// POR QUÉ EXISTE: Regla del dueño (28-dic-2026). Aquí se pierde dinero.
// DEPENDE DE: @electric-sql/pglite en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/precio_minimo.mjs <repo>/supabase/erp
// =====================================================================
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const { PGlite } = await import(pathToFileURL(
  path.join(process.cwd(), 'node_modules', '@electric-sql', 'pglite', 'dist', 'index.js')).href);
const dir = process.argv[2];
const db = new PGlite();
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}',
    raw_app_meta_data jsonb default '{}', deleted_at timestamptz, banned_until timestamptz,
    email_confirmed_at timestamptz default now(), last_sign_in_at timestamptz, created_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to authenticated, anon; grant execute on function auth.uid() to authenticated, anon;
`);
const correr = async (f) => db.exec(fs.readFileSync(path.join(dir, f), 'utf8')).catch((e) => { console.log('ERROR en', f, e.message); process.exit(1); });
for (const f of fs.readdirSync(dir).filter((x) => /^\d\d_.*\.sql$/.test(x) && !x.startsWith('00')).sort()) await correr(f);
// Se pueden volver a correr.
for (const f of ['59_precio_minimo.sql']) if (fs.existsSync(path.join(dir, f))) await correr(f);

let pass = 0, fail = 0;
const ok = (n, c, d = '') => { if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, d); } };
const q = async (s, p) => (await db.query(s, p)).rows;
const one = async (s, p) => (await q(s, p))[0];
const falla = async (n, s, p, codigo) => q(s, p).then(() => ok(n, false, 'no falló'), (e) => ok(n, e.message.includes(codigo), e.message));
const as = async (uid) => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); ${uid ? 'set role authenticated;' : ''}`);
const id = (n) => `00000000-0000-0000-0000-0000000000${n}`;
const U = { owner: id('a0'), ven: id('b1'), ajeno: id('d1') };
for (const [n, u] of Object.entries(U)) await q(`insert into auth.users (id,email) values ($1,$2)`, [u, `${n}@evi.test`]);
await q(`select app.set_owner('owner@evi.test')`);
await as(U.owner);
const E = (await one(`select public.create_company('FAR','Farmacia','1','farmacia') id`)).id;
const E2 = (await one(`select public.create_company('OTR','Otra','2','otro') id`)).id;
await q(`select public.set_member($1,$2,'vendedor',true)`, [E, U.ven]);

const publico = (await one(`select id from price_lists where company_id=$1 and is_default`, [E])).id;
const ajena = (await one(`select id from price_lists where company_id=$1 and is_default`, [E2])).id;
const mayor = (await one(`insert into price_lists (company_id,name) values ($1,'Mayorista 54') returning id`, [E])).id;
const prod = (await one(`insert into products (company_id,kind,name,base_unit) values ($1,'presentacion','Jumbo','unidad') returning id`, [E])).id;
const nuevaVariante = async (n) => (await one(`insert into product_variants (company_id,product_id,sku,name) values ($1,$2,$3,$3) returning id`, [E, prod, n])).id;
const v = await nuevaVariante('A'), v2 = await nuevaVariante('B');
const pres = async (n, f, surtida = false) => (await one(`insert into presentations (company_id,product_id,name,factor,is_assorted) values ($1,$2,$3,$4,$5) returning id`, [E, prod, n, f, surtida])).id;
const pU = await pres('Unidad', 1), pF = await pres('Fardo', 6), pC = await pres('Caja', 24, true);
const precio = (l, p, m, desde = 1, variante = null) => q(`insert into prices (company_id,price_list_id,presentation_id,price,min_qty,variant_id) values ($1,$2,$3,$4,$5,$6)`, [E, l, p, m, desde, variante]);
await precio(publico, pU, 20); await precio(publico, pU, 18, 12); await precio(publico, pU, 14, 100);
await precio(publico, pF, 88); await precio(publico, pF, 84, 10); await precio(publico, pF, 90, 1, v2); await precio(publico, pC, 320);
await precio(mayor, pF, 80);
const sup = (await one(`insert into suppliers (company_id,nit,name) values ($1,'111111','Dist') returning id`, [E])).id;
const tienda = (await one(`select id from locations where company_id=$1 and code='TIENDA'`, [E])).id;
const k = () => crypto.randomUUID();
await q(`select public.confirm_purchase_receipt($1,$2,$3)`, [E, k(), JSON.stringify({ supplier_id: sup, location_id: tienda, lines: [v, v2].map((x) => ({ presentation_id: pU, variant_id: x, quantity: 50000, unit_cost: 5 })) })]);

const cliente = (await one(`select public.save_customer($1,null,$2) id`, [E, JSON.stringify({ nombre: 'Pedro' })])).id;
const mayorista = (await one(`select public.save_customer($1,null,$2) id`, [E, JSON.stringify({ nombre: 'Ana', lista_precio: mayor })])).id;
const reg = (await one(`select id from cash_registers where company_id=$1`, [E])).id;
await as(U.ven);
const ses = (await one(`select public.open_cash_session($1,$2,'{"100":1}') id`, [E, reg])).id;
const SQL = `select public.confirm_sale($1,$2,$3) id`;
const vender = (lines, quien = cliente, extra = {}) => {
  const total = Number(lines.reduce((a, l) => a + Math.round(l.unit_price * 100) * l.quantity, 0) / 100);
  return [E, k(), JSON.stringify({ cash_session_id: ses, customer_id: quien, expected_total: total, payments: total ? [{ method: 'efectivo', amount: total }] : [], lines, ...extra })];
};
const L = (p, n, m, modo, variante = v) => ({ presentation_id: p, quantity: n, unit_price: m, ...(variante ? { variant_id: variante } : {}), ...(modo ? { unit_mode: modo } : {}) });
const cobra = async (n, lines, esperado, quien, extra) => {
  try {
    const r = await one(SQL, vender(lines, quien, extra));
    const s = await one(`select total::float t, discount::float d from sales where id=$1`, [r.id]);
    ok(n, s.t === esperado && s.d === 0, JSON.stringify(s));
  } catch (e) { ok(n, false, e.message); }
};

// Cada unidad costó Q5.00: el fardo de 6, Q30.00.
const venta = async (r) => one(`select s.total::float t, s.subtotal::float s, s.discount::float d, l.list_price::float lista, l.unit_price::float cobrado, l.discount::float ld
  from sales s join sale_lines l on l.sale_id = s.id where s.id=$1 order by l.line_no limit 1`, [r.id]);

console.log('\n== Más que la lista');
{
  const x = await venta(await one(SQL, vender([L(pF, 2, 100)])));
  ok('cobra el precio subido', x.t === 200 && x.cobrado === 100, JSON.stringify(x));
  ok('recuerda el de lista y no hay descuento', x.lista === 88 && x.d === 0 && x.ld === 0 && x.s === 200, JSON.stringify(x));
}
await falla('lo subido no tapa la rebaja de otra línea', SQL, vender([L(pF, 1, 500), L(pU, 1, 10)]), 'REQUIERE_AUTORIZACION: descuento');

console.log('\n== Bajo el costo');
await falla('un vendedor', SQL, vender([L(pF, 1, 29.99)]), 'VENTA_BAJO_COSTO: Jumbo');
await falla('gratis', SQL, vender([L(pU, 1, 0)]), 'VENTA_BAJO_COSTO');
await falla('escondido entre líneas con ganancia', SQL, vender([L(pF, 10, 84), L(pU, 1, 4, 'aparte')]), 'VENTA_BAJO_COSTO');
await as(U.owner);
await falla('el Dueño tampoco', SQL, vender([L(pF, 1, 29.99)]), 'VENTA_BAJO_COSTO');
{
  const pago = vender([L(pU, 1, 4)]);
  const ap = (await one(`select public.request_approval($1,'bajo_costo','sale',$2,$3,null,null,'x') id`, [E, pago[1], pago[2]])).id;
  await q(`select public.decide_approval($1,true,'ok')`, [ap]);
  await falla('ni con autorización aprobada', SQL, [pago[0], pago[1], JSON.stringify({ ...JSON.parse(pago[2]), approvals: { bajo_costo: ap } })], 'VENTA_BAJO_COSTO');
}
{
  const x = await venta(await one(SQL, vender([L(pF, 1, 30)])));
  ok('justo al costo sí se vende', x.t === 30, JSON.stringify(x));
}
const antes = Number((await one(`select count(*) n from sales where company_id=$1`, [E])).n);
await q(SQL, vender([L(pF, 1, 10)])).catch(() => null);
ok('lo rechazado no deja venta', Number((await one(`select count(*) n from sales where company_id=$1`, [E])).n) === antes);
await falla('la función interna no se llama por fuera', `select app.sale_add_line($1,$1,1,'{}',$1,$1,$1)`, [E], 'permission denied');
console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
