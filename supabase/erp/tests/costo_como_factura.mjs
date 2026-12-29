// =====================================================================
// costo_como_factura.mjs — lo comprado a Q80.00 se registra a Q80.00
// PROPÓSITO: Probar 65_costo_como_factura.sql: recepción, pedido, compra en
//            ruta, y que lo anterior se siga leyendo igual.
// POR QUÉ EXISTE: Un costo mal leído cambia ganancias y precios sugeridos.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/costo_como_factura.mjs <repo>/supabase/erp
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
await correr('65_costo_como_factura.sql');   // se puede volver a correr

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

const mirar = async (sql, p) => { await as(null); const r = await one(sql, p); await as(U.owner); return r; };
const n = (x) => Number(x);
const cuenta = async (c) => n((await mirar(`select coalesce(sum(debit-credit),0) n from ledger_lines where company_id=$1 and account_id=app.account_id($1,$2)`, [E, c])).n);
const RECIBIR = `select public.confirm_purchase_receipt($1,$2,$3) id`, FACTURAR = `select public.confirm_supplier_invoice($1,$2,$3) id`,
  PEDIR = `select public.confirm_purchase_order($1,$2,$3) id`, REVISAR = `select public.review_purchase_order($1,$2,$3) id`,
  RUTA = `select public.confirm_route_purchase($1,$2,$3) id`;
const j = JSON.stringify;
const linea = (x, q, c, mas = {}) => ({ presentation_id: x.u, variant_id: x.v, quantity: q, unit_cost: c, ...mas });
const recibir = async (lines, extra = {}) => (await one(RECIBIR, [E, k(), j({ supplier_id: sup, location_id: bodega, lines, ...extra })])).id;
const marca = async (r) => (await mirar(`select bool_and(cost_as_paid) m from purchase_receipt_lines where receipt_id=$1`, [r])).m;
const factura = (receipts, total) => j({ supplier_id: sup, receipt_ids: receipts, doc_kind: 'factura', fel_series: 'A', fel_number: String(Math.random()).slice(2, 11),
  invoice_date: dia(0), due_date: dia(0), subtotal: total, discount: 0, vat: 0, total });

console.log('\n== Comprar a Q80.00');
await as(U.owner);
const r1 = await recibir([linea(A, 1, 80, { cost_as_paid: true })]);
ok('entra al inventario a Q80.00', (await cuenta('inventario')) === 80 && n((await mirar(`select avg_cost c from variant_costs where variant_id=$1`, [A.v])).c) === 80);
ok('queda marcada tal cual', (await marca(r1)) === true);
await one(FACTURAR, [E, k(), factura([r1], 80)]);
ok('la factura cuadra sin diferencia ni IVA', (await cuenta('cxp')) === -80 && (await cuenta('recepciones_por_facturar')) === 0
  && (await cuenta('diferencia_compras')) === 0 && (await cuenta('iva_credito')) === 0);

console.log('\n== Versión anterior de la app');
const r2 = await recibir([linea(A, 1, 100)]);
ok('sin el dato queda como antes', (await marca(r2)) === false);
const panel = await mirar(`select app.panel_received($1, app.gt_today()) r`, [E]);
ok('el Dashboard suma 80 + 112', n(panel.r.total) === 192, j(panel.r));
await as(U.owner);
const rep = (await one(`select public.business_report($1,$2,$2) r`, [E, dia(0)])).r;
ok('el reporte del negocio también', n(rep.proveedores[0].total) === 192, j(rep.proveedores));

console.log('\n== Pedido y compra en ruta');
const pedido = async (mas) => {
  const o = (await one(PEDIR, [E, k(), j({ supplier_id: sup, expected_date: dia(0), lines: [linea(A, 2, 80, { ...mas, bonuses: [{ presentation_id: A.u, variant_id: A.v, quantity: 1 }] })] })])).id;
  return { o, l: (await mirar(`select id, cost_as_paid m from purchase_order_lines where order_id=$1 and not is_bonus`, [o])) };
};
const revisar = async (p, q) => (await one(REVISAR, [E, k(), j({ order_id: p.o, location_id: bodega, lines: [{ order_line_id: p.l.id, quantity: q }] })])).id;
const nuevo = await pedido({ cost_as_paid: true }), viejo = await pedido({});
ok('el pedido guarda cómo se anotó', nuevo.l.m === true && viejo.l.m === false);
ok('al revisar se conserva', (await marca(await revisar(nuevo, 1))) === true && (await marca(await revisar(viejo, 1))) === false);
const r3 = await recibir([linea(A, 1, 80, { order_line_id: nuevo.l.id })], { order_id: nuevo.o });
ok('recibir con la app anterior toma lo del pedido', (await marca(r3)) === true);
const r4 = await recibir([linea(A, 1, 89.6, { order_line_id: viejo.l.id, cost_as_paid: true })], { order_id: viejo.o });
ok('recibir un pedido viejo con la nueva, tal cual', (await marca(r4)) === true);
const ajena = (await one(`insert into suppliers (company_id,nit,name) values ($1,'222','Ajeno') returning id`, [E2])).id;
await falla('un proveedor de otra empresa no pasa', RECIBIR, [E, k(), j({ supplier_id: ajena, location_id: bodega, lines: [linea(A, 1, 80)] })], 'PROVEEDOR_INVALIDO');

const antes = [await cuenta('recepciones_por_facturar'), await cuenta('diferencia_compras')];
const f = (await one(RUTA, [E, k(), j({ supplier_id: sup, expected_date: dia(0), lines: [linea(A, 1, 80, { cost_as_paid: true })],
  invoice: { doc_kind: 'factura', fel_number: 'R1', invoice_date: dia(0), due_date: dia(0), subtotal: 80, discount: 0, vat: 0, total: 80 } })])).id;
const o = await mirar(`select o.id o, l.id from purchase_orders o join purchase_order_lines l on l.order_id=o.id where o.paid_invoice_id=$1`, [f]);
const r5 = await revisar({ o: o.o, l: { id: o.id } }, 1);
ok('la compra en ruta entra a Q80.00 y cuadra', (await marca(r5)) === true && (await cuenta('recepciones_por_facturar')) === antes[0] && (await cuenta('diferencia_compras')) === antes[1]);
ok('todos los asientos cuadran', n((await mirar(`select count(*) n from (select entry_id from ledger_lines group by entry_id having sum(debit)<>sum(credit)) x`)).n) === 0);

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
