// =====================================================================
// cotizar_despues.mjs — la lista de compra del día
// PROPÓSITO: Probar 62_cotizar_despues.sql: anotar, juntar costos, quitar,
//            que salga sola al comprar o pedir, y permisos por empresa.
// POR QUÉ EXISTE: Sus disparadores corren al guardar cada compra: no deben
//            frenarla ni quitar de la lista lo que no se compró.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/cotizar_despues.mjs <repo>/supabase/erp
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
await correr('62_cotizar_despues.sql');   // se puede volver a correr

let pass = 0, fail = 0;
const ok = (n, c, d = '') => { if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, d); } };
const q = async (s, p) => (await db.query(s, p)).rows;
const one = async (s, p) => (await q(s, p))[0];
const falla = async (n, s, p, codigo) => q(s, p).then(() => ok(n, false, 'no falló'), (e) => ok(n, e.message.includes(codigo), e.message));
const as = async (uid) => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); ${uid ? 'set role authenticated;' : ''}`);
const id = (n) => `00000000-0000-0000-0000-0000000000${n}`;
const U = { owner: id('a0'), caj: id('b1'), bod: id('b2'), ger: id('b3'), ven: id('b4'), ajeno: id('d1') };
for (const [n, u] of Object.entries(U)) await q(`insert into auth.users (id,email) values ($1,$2)`, [u, `${n}@evi.test`]);
await q(`select app.set_owner('owner@evi.test')`);
await as(U.owner);
const E = (await one(`select public.create_company('FAR','Farmacia','1','farmacia') id`)).id;
const E2 = (await one(`select public.create_company('OTR','Otra','2','otro') id`)).id;
for (const [u, r] of [[U.caj, 'cajero'], [U.bod, 'bodeguero'], [U.ger, 'gerente'], [U.ven, 'vendedor']]) await q(`select public.set_member($1,$2,$3,true)`, [E, u, r]);
const publico = (await one(`select id from price_lists where company_id=$1 and is_default`, [E])).id;
const tienda = (await one(`select id from locations where company_id=$1 and code='TIENDA'`, [E])).id;
const bodega = (await one(`select id from locations where company_id=$1 and code='BODEGA'`, [E])).id;
const sup = (await one(`insert into suppliers (company_id,nit,name) values ($1,'111111','Dist') returning id`, [E])).id;
const k = () => crypto.randomUUID();
const dia = (n) => new Date(Date.now() - 6 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const producto = async (nombre, vence, precio) => {
  const p = (await one(`insert into products (company_id,kind,name,base_unit,controls_expiry) values ($1,'presentacion',$2,'unidad',$3) returning id`, [E, nombre, vence])).id;
  const v = (await one(`insert into product_variants (company_id,product_id,sku,name) values ($1,$2,$3,$3) returning id`, [E, p, nombre])).id;
  const u = (await one(`insert into presentations (company_id,product_id,name,factor) values ($1,$2,'Unidad',1) returning id`, [E, p])).id;
  await q(`insert into prices (company_id,price_list_id,presentation_id,price) values ($1,$2,$3,$4)`, [E, publico, u, precio]);
  return { v, u };
};
const A = await producto('Agua', false, 10), J = await producto('Jarabe', true, 20);

const mirar = async (sql, p) => { const uid = (await one(`select current_setting('request.jwt.claim.sub', true) u`)).u; await as(null); const r = await one(sql, p); await as(uid); return r; };
const cuenta = async (c) => Number((await mirar(`select coalesce(sum(debit-credit),0) n from ledger_lines where company_id=$1 and account_id=app.account_id($1,$2)`, [E, c])).n);
const hay = async (x) => Number((await mirar(`select coalesce(sum(s.quantity),0) n from stock_levels s join locations l on l.id=s.location_id and l.kind='interna' where s.variant_id=$1`, [x.v])).n);
const cuadra = async () => Number((await mirar(`select count(*) n from (select entry_id from ledger_lines group by entry_id having sum(debit)<>sum(credit)) x`)).n) === 0;
const COMPRAR = `select public.confirm_route_purchase($1,$2,$3) id`, REVISAR = `select public.review_purchase_order($1,$2,$3) id`,
  CERRAR = `select public.close_purchase_order($1,$2,$3) id`, RECIBIR = `select public.confirm_purchase_receipt($1,$2,$3) id`,
  ANULAR = `select public.void_purchase($1,$2,$3,$4) r`;
const linea = (x, n, c, bonuses) => ({ presentation_id: x.u, variant_id: x.v, quantity: n, unit_cost: c, ...(bonuses ? { bonuses } : {}) });
const compra = (lines, invoice, extra = {}) => JSON.stringify({ supplier_id: sup, expected_date: dia(0), lines, ...extra,
  invoice: { doc_kind: 'factura', fel_series: 'A', fel_number: String(Math.floor(Math.random() * 1e9)), invoice_date: dia(0), due_date: dia(0), discount: 0, ...invoice } });
const pedidoDe = (f) => mirar(`select * from purchase_orders where paid_invoice_id=$1`, [f]);
const lineasDe = async (o) => { const uid = (await one(`select current_setting('request.jwt.claim.sub', true) u`)).u; await as(null); const r = await q(`select * from purchase_order_lines where order_id=$1 order by is_bonus, unit_cost`, [o]); await as(uid); return r; };
const rev = (o, lines, loc = bodega) => JSON.stringify({ order_id: o, location_id: loc, lines });

const ANOTAR = `select public.quote_later($1,$2,$3)`, QUITAR = `select public.quote_later_remove($1,$2)`, LISTA = `select public.quote_later_list($1) l`,
  PEDIR = `select public.confirm_purchase_order($1,$2,$3) id`;
const lista = async (e = E) => (await one(LISTA, [e])).l;
const it = (x, n, c) => ({ presentation_id: x.u, variant_id: x.v, quantity: n, ...(c === undefined ? {} : { unit_cost: c }) });
const anotar = (prov, ...items) => q(ANOTAR, [E, prov, JSON.stringify(items)]);
const sup2 = (await one(`insert into suppliers (company_id,nit,name) values ($1,'222222','Mercado') returning id`, [E])).id;
const supOtra = (await one(`insert into suppliers (company_id,nit,name) values ($1,'333333','Ajeno') returning id`, [E2])).id;
const recibir = (lines, extra = {}) => q(RECIBIR, [E, k(), JSON.stringify({ supplier_id: sup, location_id: tienda, lines, ...extra })]);
const pedir = async (...lines) => (await one(PEDIR, [E, k(), JSON.stringify({ supplier_id: sup, expected_date: dia(1), lines })])).id;

console.log('— Anotar');
await as(U.bod);
await anotar(sup, it(A, 5, 9), it(J, 2));
let l = await lista();
ok('quedan los dos', l.length === 2, JSON.stringify(l));
ok('con cantidad y costo del proveedor', Number(l[0].cantidad) === 5 && l[0].costos[0].proveedor === 'Dist' && Number(l[0].costos[0].costo) === 9, JSON.stringify(l[0]));
ok('sin costo escrito no hay cotización', l[1].costos.length === 0);
ok('la fecha es la de Guatemala', l[0].desde === dia(0), l[0].desde);
await as(U.ger);
await anotar(sup2, it(A, 7, 8.5));
l = await lista();
ok('otra persona ve y suma en la misma fila', l.length === 2 && Number(l[0].cantidad) === 7 && l[0].costos.length === 2);
ok('el menor costo va primero', l[0].costos[0].proveedor === 'Mercado');
await anotar(sup2, it(A, 7, 8.25));
l = await lista();
ok('el mismo proveedor cambia su costo', l[0].costos.length === 2 && Number(l[0].costos[0].costo) === 8.25);
await anotar(null, it(A, 7, 1));
ok('sin proveedor no se guarda el costo', (await lista())[0].costos.length === 2);
await anotar(sup, it(A, 7, 0));
ok('un costo en cero no es cotización', Number((await lista())[0].costos[1].costo) === 9);

console.log('— Lo que no se acepta');
for (const [n, i] of [['cantidad cero', it(A, 0)], ['cantidad negativa', it(A, -1)], ['cantidad NaN', it(A, 'NaN')], ['cantidad que redondea a cero', it(A, 0.0001)], ['sin cantidad', { presentation_id: A.u, variant_id: A.v }],
  ['costo negativo', it(A, 1, -1)], ['costo infinito', it(A, 1, 'Infinity')], ['presentación de otro producto', { ...it(A, 1), presentation_id: J.u }]]) await falla(n, ANOTAR, [E, sup, JSON.stringify([i])], 'LINEA_INVALIDA');
await falla('lista vacía', ANOTAR, [E, sup, '[]'], 'DOCUMENTO_VACIO');
await falla('no es una lista', ANOTAR, [E, sup, '{}'], 'DOCUMENTO_VACIO');
await falla('más de 50', ANOTAR, [E, sup, JSON.stringify(Array(51).fill(it(A, 1)))], 'DOCUMENTO_VACIO');
await falla('proveedor de otra empresa', ANOTAR, [E, supOtra, JSON.stringify([it(A, 1)])], 'PROVEEDOR_INVALIDO');
await falla('si una falla no queda ninguna', ANOTAR, [E, sup2, JSON.stringify([it(J, 99, 3), it(A, 0)])], 'LINEA_INVALIDA');
ok('la buena de ese intento tampoco cambió', Number((await lista())[1].cantidad) === 2 && (await lista())[1].costos.length === 0);
await as(U.owner);
await falla('producto de otra empresa', ANOTAR, [E2, null, JSON.stringify([it(A, 1)])], 'LINEA_INVALIDA');

console.log('— Quitar');
await as(U.bod);
const jar = (await lista())[1].id;
await q(QUITAR, [E, jar]);
ok('sale de la lista', (await lista()).length === 1);
await q(QUITAR, [E, jar]);
ok('quitarlo dos veces no falla', (await lista()).length === 1);
await anotar(sup, it(J, 3, 15));
ok('se puede volver a anotar, sin los costos viejos', (await lista()).length === 2 && (await lista())[1].costos.length === 1);

console.log('— Sale sola');
await as(U.ger);
await recibir([linea(A, 1, 8)]);
l = await lista();
ok('al registrar la compra sale solo lo comprado', l.length === 1 && l[0].variante_id === J.v, JSON.stringify(l));
await pedir(linea(J, 3, 15));
ok('al pedirlo también sale', (await lista()).length === 0);
await anotar(sup, it(A, 2), it(J, 1));
await q(COMPRAR, [E, k(), compra([linea(A, 2, 8)], { subtotal: 16, vat: 0, total: 16, doc_kind: 'sin_documento', fel_number: 'P1', fel_series: null })]);
l = await lista();
ok('al comprar en ruta sale lo comprado', l.length === 1 && l[0].variante_id === J.v, JSON.stringify(l));
await q(QUITAR, [E, l[0].id]);
const p = await pedir(linea(A, 4, 8));
await anotar(sup2, it(A, 6, 7));
const pl = (await one(`select id from purchase_order_lines where order_id=$1`, [p])).id;
await recibir([{ ...linea(A, 4, 8), order_line_id: pl }], { order_id: p });
ok('recibir un pedido anterior no lo quita', (await lista()).length === 1);
await pedir(linea(J, 1, 15, [{ presentation_id: A.u, variant_id: A.v, quantity: 1 }]));
ok('una bonificación no lo quita', (await lista()).length === 1);
await falla('una compra que falla no lo quita', RECIBIR, [E, k(), JSON.stringify({ supplier_id: sup, location_id: tienda, lines: [linea(A, 1, 8), linea(A, 0, 8)] })], '');
ok('sigue en la lista', (await lista()).length === 1);

console.log('— Permisos');
for (const [n, u] of [['Cajero', U.caj], ['Vendedor', U.ven], ['persona ajena', U.ajeno]]) {
  await as(u);
  await falla(`${n} no la ve`, LISTA, [E], 'SIN_PERMISO');
  await falla(`${n} no anota`, ANOTAR, [E, null, JSON.stringify([it(A, 1)])], 'SIN_PERMISO');
  await falla(`${n} no quita`, QUITAR, [E, jar], 'SIN_PERMISO');
}
await as(U.ger);
await falla('no se ve la de otra empresa', LISTA, [E2], 'SIN_PERMISO');
await falla('la tabla está cerrada', `select * from purchase_quotes`, [], 'permission denied');
await falla('los costos están cerrados', `select * from purchase_quote_prices`, [], 'permission denied');
await falla('no se cierra desde afuera', `select app.close_quotes($1,$2,now())`, [E, A.v], 'permission denied');
await as(U.owner);
const mia = (await lista())[0].id;
await q(QUITAR, [E2, mia]);
ok('con otra empresa no se quita', (await lista()).length === 1);
await as(null);
await db.exec('set role anon');
await falla('sin sesión no se ve', LISTA, [E], 'permission denied');
await as(U.owner);
ok('todos los asientos cuadran', await cuadra());

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
