// =====================================================================
// ver_costos.mjs — los costos se ven según el permiso
// PROPÓSITO: Probar 73_ver_costos.sql y 74_cerrar_costos.sql: quién lee
//            costos, compras y proveedores, y que vender y revisar entregas
//            sigan funcionando sin verlos.
// POR QUÉ EXISTE: Pedido del dueño (31-dic-2026): quien compra los ve; quien
//            solo cobra, no.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/ver_costos.mjs <repo>/supabase/erp
//             REAL=1: sin 58 ni 64. ANTES=1: sin 74 (debe fallar).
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
// Cómo está la base real (sin 58 ni 64) y, con ANTES=1, sin 74: así se ve qué se podía leer.
const fuera = [...(process.env.REAL ? ['58', '64'] : []), ...(process.env.ANTES ? ['74'] : [])];
for (const f of fs.readdirSync(dir).filter((x) => /^\d\d_.*\.sql$/.test(x) && !x.startsWith('00') && !fuera.includes(x.slice(0, 2))).sort()) await correr(f);
if (process.env.ANTES) process.on('uncaughtException', (e) => { console.log('  ✗ se cortó:', e.message); process.exit(1); });
else { await correr('73_ver_costos.sql'); await correr('74_cerrar_costos.sql'); }   // se pueden volver a correr

let pass = 0, fail = 0;
const ok = (n, c, d = '') => { if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, d); } };
const q = async (s, p) => (await db.query(s, p)).rows;
const one = async (s, p) => (await q(s, p))[0];
const falla = async (n, s, p, codigo) => q(s, p).then(() => ok(n, false, 'no falló'), (e) => ok(n, e.message.includes(codigo), e.message));
const as = async (uid) => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); ${uid ? 'set role authenticated;' : ''}`);
const id = (n) => `00000000-0000-0000-0000-0000000000${n}`;
const U = { owner: id('a0'), caj: id('b1'), bod: id('b2'), ger: id('b3'), ven: id('b4'), con: id('b5'), comp: id('b6'), solo: id('b7'), ajeno: id('d1') };
for (const [n, u] of Object.entries(U)) await q(`insert into auth.users (id,email) values ($1,$2)`, [u, `${n}@evi.test`]);
await q(`select app.set_owner('owner@evi.test')`);
await as(U.owner);
const E = (await one(`select public.create_company('FAR','Farmacia','1','farmacia') id`)).id;
const E2 = (await one(`select public.create_company('OTR','Otra','2','otro') id`)).id;
for (const [u, r] of [[U.caj, 'cajero'], [U.bod, 'bodeguero'], [U.ger, 'gerente'], [U.ven, 'vendedor'], [U.con, 'contador'], [U.comp, 'cajero'], [U.solo, 'cajero']]) await q(`select public.set_member($1,$2,$3,true)`, [E, u, r]);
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


const j = JSON.stringify;
await q(`select public.set_member_permission($1,$2,'compra.pedir',true)`, [E, U.comp]);
await q(`select public.set_member_permission($1,$2,'costos.ver',true)`, [E, U.solo]);
const linea = (x, n, c) => ({ presentation_id: x.u, variant_id: x.v, quantity: n, unit_cost: c, cost_as_paid: true });
await as(U.bod);
await q(`select public.confirm_purchase_receipt($1,$2,$3) id`, [E, k(), j({ supplier_id: sup, location_id: tienda, lines: [linea(A, 100, 6)] })]);
const pedido = (await one(`select public.confirm_purchase_order($1,$2,$3) id`, [E, k(), j({ supplier_id: sup, expected_date: dia(0), lines: [linea(A, 10, 6.5)] })])).id;
await as(U.owner);
const cajaId = (await one(`select id from cash_registers where company_id=$1 limit 1`, [E]))?.id
  ?? (await one(`insert into cash_registers (company_id,name,location_id) values ($1,'Caja 2',$2) returning id`, [E, tienda])).id;

console.log('Vender sin ver costos');
await as(U.caj);
const turno = (await one(`select public.open_cash_session($1,$2,$3) id`, [E, cajaId, j({ 100: 1 })])).id;
const vender = (precio, n) => q(`select public.confirm_sale($1,$2,$3) id`, [E, k(), j({ cash_session_id: turno, expected_total: precio * n,
  lines: [{ presentation_id: A.u, variant_id: A.v, quantity: n, unit_price: precio }], payments: [{ method: 'efectivo', amount: precio * n }] })]);
const venta = (await vender(10, 3))[0].id;
ok('el Cajero vende', !!venta);
const bajo = async (l) => (await one(`select public.lines_below_cost($1,$2) r`, [E, j(l)])).r;
ok('avisa si queda bajo el costo, en orden', j(await bajo([{ total: 10, items: { [A.v]: 1 } }, { total: 5, items: { [A.v]: 1 } }, { total: 12, items: { [A.v]: 2 } }])) === '[false,true,false]');
ok('sin renglones no falla', j(await bajo([])) === '[]');
await falla('un dato que no es lista se rechaza', `select public.lines_below_cost($1,$2)`, [E, '{}'], 'DATO_INVALIDO');

const cuantas = async (sql, p = []) => { try { return (await q(sql, p)).length; } catch (e) { return e.message.includes('permission denied') ? 'negado' : e.message; } };
const TABLAS = ['variant_costs', 'cost_layers', 'purchase_receipt_lines'];
const ver = async () => {
  const r = {};
  for (const t of TABLAS) r[t] = await cuantas(`select * from ${t}`);
  const pedir = async (sql, p) => { try { return Number((await one(sql, p)).c); } catch (e) { return e.message.includes('SIN_PERMISO') ? 0 : e.message; } };
  r.movimiento = await pedir(`select coalesce(max(unit_cost),0) c from public.move_costs($1, (select array_agg(id) from stock_moves where company_id=$1))`, [E]);
  r.pedido = await pedir(`select coalesce(max(unit_cost),0) c from public.order_line_costs($1,$2)`, [E, [pedido]]);
  return r;
};
console.log('Quién ve costos');
for (const [n, u] of Object.entries({ Dueño: U.owner, Gerente: U.ger, Bodeguero: U.bod, Contador: U.con, 'Cajero que compra': U.comp, 'Cajero con «Ver costos»': U.solo })) {
  await as(u); const r = await ver();
  ok(`${n}: ve los costos`, TABLAS.every((t) => r[t] > 0) && r.movimiento > 0 && r.pedido > 0, j(r));
  ok(`${n}: línea de tiempo`, (await q(`select * from public.product_timeline($1,$2)`, [E, [A.v]])).some((x) => Number(x.bought) === 100 && Number(x.sold) === 3));
}
for (const [n, u] of Object.entries({ Cajero: U.caj, Vendedor: U.ven, 'De otra empresa': U.ajeno })) {
  await as(u); const r = await ver();
  ok(`${n}: no ve costos`, TABLAS.every((t) => r[t] === 0) && r.movimiento === 0 && r.pedido === 0, j(r));
  await falla(`${n}: sin línea de tiempo`, `select * from public.product_timeline($1,$2)`, [E, [A.v]], 'SIN_PERMISO');
}
console.log('Columnas del costo');
await as(U.caj);
for (const [t, c] of [['stock_moves', 'unit_cost'], ['sale_lines', 'unit_cost'], ['sale_line_components', 'unit_cost'], ['sales', 'cost_total'], ['purchase_order_lines', 'unit_cost'], ['inventory_document_lines', 'unit_cost']])
  ok(`${t}.${c} no se lee directo`, (await cuantas(`select ${c} from ${t}`)) === 'negado');
ok('sí lee el resto de los movimientos', (await cuantas(`select id, quantity, note from stock_moves`)) > 0);
ok('sí lee su venta y sus renglones', (await cuantas(`select id, total from sales where id=$1`, [venta])) === 1 && (await cuantas(`select id, unit_price, line_total from sale_lines where sale_id=$1`, [venta])) === 1);
ok('no recibe costos de renglones de venta', (await q(`select * from public.sale_line_costs($1,(select array_agg(id) from sale_lines))`, [E])).length === 0);
await as(U.owner);
ok('el Dueño sí, y es el real', Number((await one(`select unit_cost c from public.sale_line_costs($1,(select array_agg(id) from sale_lines))`, [E])).c) === 6);

console.log('Revisar una entrega sin ver costos');
await as(U.caj);
ok('ve el pedido, sus líneas y el proveedor', (await cuantas(`select id, number from purchase_orders`)) === 1 && (await cuantas(`select id, quantity, qty_received from purchase_order_lines`)) === 1 && (await cuantas(`select name from suppliers`)) === 1);
ok('el seguimiento le responde', Array.isArray((await one(`select public.purchase_order_tracking($1) r`, [E])).r));
await as(U.ven);
ok('el Vendedor no ve pedidos ni proveedores', (await cuantas(`select id from purchase_orders`)) === 0 && (await cuantas(`select id from suppliers`)) === 0 && (await cuantas(`select id from purchase_receipts`)) === 0);
await falla('ni el seguimiento', `select public.purchase_order_tracking($1)`, [E], 'SIN_PERMISO');
await falla('ni los acuerdos', `select public.order_agreements($1)`, [E], 'SIN_PERMISO');

console.log('Quitar el permiso');
await as(U.owner);
await q(`select public.set_member_permission($1,$2,'costos.ver',false)`, [E, U.solo]);
await as(U.solo);
ok('deja de ver costos al quitárselo', (await cuantas(`select * from variant_costs`)) === 0);
await as(null);
const abiertas = await q(`select p.proname n from pg_proc p where p.proname in ('move_costs','order_line_costs','sale_line_costs','lines_below_cost','product_timeline') and has_function_privilege('anon', p.oid, 'execute')`);
ok('sin sesión no se puede llamar nada', abiertas.length === 0, j(abiertas));
const compras = await q(`select tablename t, qual from pg_policies where schemaname='public' and cmd in ('SELECT','ALL') and tablename ~ '^(purchase_|supplier|variant_costs|cost_layers|quote)' and qual like '%is_member%'`);
ok('ninguna tabla de compras queda abierta a todos', compras.length === 0, j(compras));
console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
