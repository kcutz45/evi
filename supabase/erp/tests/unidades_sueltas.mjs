// =====================================================================
// unidades_sueltas.mjs — unidades sueltas junto a un fardo
// PROPÓSITO: Probar 57_unidades_sueltas.sql: precio del fardo, consumo aparte
//            y que nadie se rebaje sin llevar el fardo. También que la
//            pantalla (src/lib) y la base cobren lo mismo en ventas al azar.
// POR QUÉ EXISTE: Regla del dueño (28-dic-2026). Si pantalla y base no
//            coinciden, la venta pide autorización o se rechaza.
// DEPENDE DE: @electric-sql/pglite en la carpeta actual; typescript del repo.
// USADO EN:   node <repo>/supabase/erp/tests/unidades_sueltas.mjs <repo>/supabase/erp
// =====================================================================
import fs from 'node:fs';
import { createRequire } from 'node:module';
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
for (const f of ['57_unidades_sueltas.sql', '58_pedidos_por_recaudar.sql', '59_precio_minimo.sql']) if (fs.existsSync(path.join(dir, f))) await correr(f);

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

console.log('\n== Sumar al pedido');
await cobra('5 fardos + 1 unidad al precio del fardo, sin descuento', [L(pF, 5, 88), L(pU, 1, 14.67, 'pedido')], 454.67);
await cobra('la escala del fardo también baja la unidad', [L(pF, 10, 84), L(pU, 2, 14, 'pedido')], 868);
await cobra('si la escala de la unidad es mejor, cobra esa', [L(pF, 5, 88), L(pU, 70, 14, 'pedido')], 1420);
await cobra('cada variante con el precio de su fardo', [L(pF, 1, 88), L(pU, 1, 15, 'pedido', v2)], 103);
await cobra('una caja surtida también cuenta', [{ ...L(pC, 1, 320, null, null), components: [{ variant_id: v, location_id: tienda, base_qty: 12 }, { variant_id: v2, location_id: tienda, base_qty: 12 }] }, L(pU, 1, 13.33, 'pedido')], 333.33);
await cobra('con la lista del cliente', [L(pF, 1, 80), L(pU, 1, 13.33, 'pedido')], 93.33, mayorista, { price_list_id: mayor });
await falla('sin fardo no hay rebaja: pide autorización', SQL, vender([L(pU, 1, 14.67, 'pedido')]), 'AUTORIZACION');
await falla('sin decir «pedido» sigue siendo descuento', SQL, vender([L(pF, 1, 88), L(pU, 1, 14.67)]), 'AUTORIZACION');
await falla('no acepta un precio mandado por la pantalla', SQL, vender([{ ...L(pU, 1, 6, 'pedido'), pack_price: 6 }]), 'AUTORIZACION');

console.log('\n== Aparte / consumo');
await cobra('5 fardos + 1 aparte a precio normal', [L(pF, 5, 88), L(pU, 1, 20, 'aparte')], 460);
await cobra('aparte y al pedido en la misma venta', [L(pF, 5, 88), L(pU, 2, 14.67, 'pedido'), L(pU, 1, 20, 'aparte')], 489.34);
await cobra('12 aparte alcanzan su propia escala', [L(pF, 5, 88), L(pU, 12, 18, 'aparte')], 656);
await cobra('sin modo, como antes: cuenta los fardos', [L(pF, 5, 88), L(pU, 1, 18)], 458);
await cobra('lo aparte no suma a la escala de las demás', [L(pU, 11, 20), L(pU, 5, 20, 'aparte')], 320);

console.log('\n== Lo que no se acepta');
await falla('un modo que no existe', SQL, vender([L(pU, 1, 20, 'otro')]), 'LINEA_INVALIDA');
await falla('el modo es solo de unidades', SQL, vender([L(pF, 1, 88, 'pedido')]), 'LINEA_INVALIDA');
// 59_precio_minimo.sql: más que la lista ya se acepta.
await cobra('cobrar más que la lista', [L(pF, 1, 88), L(pU, 1, 15, 'pedido')], 103);
await falla('las piezas de adentro no se llaman por fuera', `select app.sale_line_ready($1,null,'{}','[]',1)`, [E], 'permission denied');

console.log('\n== Pantalla y base cobran igual');
const { TICKET_VACIO, agregarLista, armarVenta } = await cargarPantalla();
const madre = { productoId: prod, nombre: 'Jumbo', habitual: null, variantes: [v, v2].map((id) => ({ id, nombre: id, existencias: { [tienda]: 4000 } })),
  presentaciones: [{ id: pU, nombre: 'Unidad', factor: 1, surtida: false, precios: [[1, 20], [12, 18], [100, 14]] }, { id: pF, nombre: 'Fardo', factor: 6, surtida: false, precios: [[1, 88], [10, 84]] },
    { id: pC, nombre: 'Caja', factor: 24, surtida: true, precios: [[1, 320]] }].map((x) => ({ ...x, precios: x.precios.map(([desde, precio]) => ({ desde, precio })) })),
  preciosSabor: [{ varianteId: v2, presentacionId: pF, precios: [{ desde: 1, precio: 90 }] }] };
const azar = (n) => Math.floor(Math.random() * n);
let iguales = 0; const VECES = 120; let peor = '';
for (let i = 0; i < VECES; i++) {
  let t = TICKET_VACIO;
  for (let j = 0; j <= azar(6); j++) {
    const presentacionId = [pU, pU, pF, pC][azar(4)];
    t = agregarLista(t, madre, [{ varianteId: [v, v2][azar(2)], presentacionId, cantidad: 1 + azar(presentacionId === pU ? 14 : 5), trato: [null, 'pedido', 'aparte'][azar(3)] }], 'busqueda', null).ticket;
  }
  const venta = armarVenta(ses, t, [], cliente);
  const conPago = { ...venta, payments: [{ method: 'efectivo', amount: venta.expected_total }] };
  try {
    const { id: idVenta } = await one(SQL, [E, k(), JSON.stringify(conPago)]);
    const s = await one(`select total::float t, discount::float d from sales where id=$1`, [idVenta]);
    if (s.t === venta.expected_total && s.d === 0) iguales++; else peor = JSON.stringify([s, venta.lines]);
  } catch (e) { peor = `${e.message} ${JSON.stringify(venta.lines.map((l) => [l.presentation_id === pU ? 'U' : l.presentation_id === pF ? 'F' : 'C', l.quantity, l.unit_price, l.unit_mode]))}`; }
}
ok(`${VECES} ventas al azar: mismo total y sin descuento`, iguales === VECES, `${iguales} ${peor}`);
console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);

// Compila src/lib en una carpeta temporal para usar el mismo cálculo de la pantalla.
async function cargarPantalla() {
  const repo = path.resolve(dir, '..', '..');
  const { default: ts } = await import(pathToFileURL(path.join(repo, 'node_modules', 'typescript', 'lib', 'typescript.js')).href);
  const os = await import('node:os');
  const salida = fs.mkdtempSync(path.join(os.tmpdir(), 'evi-lib-'));
  for (const n of ['constants', 'precioManual', 'preciosMadre', 'ticketMadre', 'lineasMadre', 'ticketCombo', 'comboSchemas', 'madreSchemas', 'formatCurrency', 'cobroTicket']) {
    const js = ts.transpileModule(fs.readFileSync(path.join(repo, 'src', 'lib', `${n}.ts`), 'utf8'), { compilerOptions: { module: 'ESNext', target: 'ES2022' } }).outputText;
    const zod = pathToFileURL(createRequire(path.join(repo, 'package.json')).resolve('zod')).href;
    fs.writeFileSync(path.join(salida, `${n}.mjs`), js.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'").replace(/from '@\/lib\/(\w+)'/g, "from './$1.mjs'").replace(/from 'zod'/g, `from '${zod}'`));
  }
  const de = (n) => import(pathToFileURL(path.join(salida, `${n}.mjs`)).href);
  return { ...(await de('ticketMadre')), ...(await de('cobroTicket')) };
}
