// =====================================================================
// pedido_visitador.mjs — el pedido que se arma por partes
// PROPÓSITO: Probar 63_pedido_visitador.sql: guardar a medias, continuar
//            desde otra cuenta, enviar una sola vez, lo acordado y permisos.
// POR QUÉ EXISTE: Dos personas pueden armar el mismo pedido: ninguna debe
//            pisar lo de la otra ni enviarlo dos veces.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/pedido_visitador.mjs <repo>/supabase/erp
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
await correr('63_pedido_visitador.sql');   // se puede volver a correr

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

const GUARDAR = `select public.save_order_draft($1,$2) v`, DESCARTAR = `select public.discard_order_draft($1,$2)`, LISTA = `select public.order_drafts($1) l`,
  ENVIAR = `select public.send_purchase_order($1,$2,$3) id`, ACUERDOS = `select public.order_agreements($1) l`;
const sup2 = (await one(`insert into suppliers (company_id,nit,name) values ($1,'222222','Mercado') returning id`, [E])).id;
const supOtra = (await one(`insert into suppliers (company_id,nit,name) values ($1,'333333','Ajeno') returning id`, [E2])).id;
const visitador = async (s, n, e = E) => (await one(`insert into supplier_visitors (company_id,supplier_id,name,phone) values ($1,$2,$3,'5555') returning id`, [e, s, n])).id;
const vA = await visitador(sup, 'Visitador A'), vB = await visitador(sup, 'Visitador B'), v2 = await visitador(sup2, 'Del mercado'), vAjeno = await visitador(supOtra, 'De otra', E2);
const L1 = [{ clave: 'x', productoId: 'p', cantidad: '3' }], L2 = [...L1, { clave: 'y', productoId: 'q', cantidad: '' }];
const armado = (x) => JSON.stringify({ version: 0, supplier_id: sup, lines: L1, ...x });
const guardar = async (x, e = E) => (await one(GUARDAR, [e, armado(x)])).v;
const lista = async (e = E) => (await one(LISTA, [e])).l;
const envio = (x) => JSON.stringify({ supplier_id: sup, expected_date: dia(1), lines: [linea(A, 5, 6)], ...x });
const enviar = async (x, key = k()) => (await one(ENVIAR, [E, key, envio(x)])).id;
const pedidos = async () => Number((await mirar(`select count(*) n from purchase_orders where company_id=$1`, [E])).n);
const asientos = async () => Number((await mirar(`select count(*) n from ledger_entries where company_id=$1`, [E])).n);

console.log('— Armar por partes');
await as(U.bod);
const d1 = k();
ok('nuevo queda en versión 1', await guardar({ id: d1, visitor_id: vA, expected_date: dia(1), pay_date: dia(9), notes: ' de vidrio ' }) === 1);
let l = await lista();
ok('se ve con proveedor, visitador, fechas y nota', l.length === 1 && l[0].proveedor === 'Dist' && l[0].visitador === 'Visitador A' && l[0].llega === dia(1) && l[0].paga === dia(9) && l[0].notas === 'de vidrio', JSON.stringify(l));
ok('las líneas vuelven como se guardaron', JSON.stringify(l[0].lineas[0]) === JSON.stringify({ clave: 'x', cantidad: '3', productoId: 'p' }) || l[0].lineas[0].cantidad === '3', JSON.stringify(l[0].lineas));
ok('no es un pedido', await pedidos() === 0);
await as(U.ger);
ok('otra persona lo continúa', await guardar({ id: d1, version: 1, visitor_id: vA, lines: L2 }) === 2);
ok('el mismo guardado repetido no falla ni sube versión', await guardar({ id: d1, version: 1, visitor_id: vA, lines: L2 }) === 2);
await as(U.bod);
await falla('quien tenía la versión vieja no la pisa', GUARDAR, [E, armado({ id: d1, version: 1, visitor_id: vA })], 'ARMADO_CAMBIADO');
await falla('otro para el mismo visitador', GUARDAR, [E, armado({ id: k(), visitor_id: vA })], 'ARMADO_REPETIDO');
const d2 = k(), d3 = k();
ok('otro visitador de la misma distribuidora sí', await guardar({ id: d2, visitor_id: vB }) === 1);
ok('y uno sin visitador también', await guardar({ id: d3 }) === 1);
await falla('pero solo uno sin visitador', GUARDAR, [E, armado({ id: k() })], 'ARMADO_REPETIDO');
await falla('pasarlo a un visitador que ya tiene', GUARDAR, [E, armado({ id: d3, version: 1, visitor_id: vB })], 'ARMADO_REPETIDO');
await falla('visitador de otro proveedor', GUARDAR, [E, armado({ id: k(), visitor_id: v2 })], 'VISITADOR_INVALIDO');
await falla('visitador de otra empresa', GUARDAR, [E, armado({ id: k(), visitor_id: vAjeno })], 'VISITADOR_INVALIDO');
await falla('proveedor de otra empresa', GUARDAR, [E, armado({ id: k(), supplier_id: supOtra })], 'PROVEEDOR_INVALIDO');
await falla('sin productos', GUARDAR, [E, armado({ id: k(), lines: [] })], 'PEDIDO_VACIO');
await falla('líneas que no son lista', GUARDAR, [E, armado({ id: k(), lines: {} })], 'PEDIDO_VACIO');
await falla('demasiado grande', GUARDAR, [E, armado({ id: k(), lines: [{ x: 'a'.repeat(300001) }] })], 'PEDIDO_VACIO');
await falla('nota larga', GUARDAR, [E, armado({ id: k(), notes: 'a'.repeat(501) })], 'NOTA_LARGA');
await falla('continuar uno que no existe', GUARDAR, [E, armado({ id: k(), version: 3 })], 'ARMADO_CERRADO');

console.log('— Enviar');
const antes = await asientos();
await falla('con versión vieja no se envía', ENVIAR, [E, k(), envio({ draft_id: d1, draft_version: 1, visitor_id: vA })], 'ARMADO_CAMBIADO');
await falla('el pago no va antes de llegar', ENVIAR, [E, k(), envio({ draft_id: d1, draft_version: 2, pay_date: dia(0) })], 'PAGO_ANTES_DE_LLEGAR');
await falla('visitador de otro proveedor al enviar', ENVIAR, [E, k(), envio({ visitor_id: v2 })], 'VISITADOR_INVALIDO');
ok('lo que falló no dejó pedidos', await pedidos() === 0 && (await lista()).length === 3);
const key = k(), datos = { draft_id: d1, draft_version: 2, visitor_id: vA, pay_date: dia(9) };
const o1 = await enviar(datos, key);
const po = await mirar(`select number, status, visitor_id, pay_date::text p from purchase_orders where id=$1`, [o1]);
ok('queda confirmado, con número, visitador y fecha de pago', po.status === 'confirmada' && po.number.startsWith('PE-') && po.visitor_id === vA && po.p === dia(9), JSON.stringify(po));
ok('sale de los que se arman', (await lista()).length === 2);
ok('repetir el envío devuelve el mismo', await enviar(datos, key) === o1 && await pedidos() === 1);
await falla('otra persona no lo envía de nuevo', ENVIAR, [E, k(), envio(datos)], 'ARMADO_CERRADO');
await falla('ni se cambia ya enviado', GUARDAR, [E, armado({ id: d1, version: 2 })], 'ARMADO_CERRADO');
ok('sigue habiendo un pedido', await pedidos() === 1);
ok('no movió el libro ni el inventario', await asientos() === antes && await hay(A) === 0);
const key2 = k(), o2 = await enviar({ visitor_id: vB }, key2);
ok('sin armar antes y sin fecha de pago', (await mirar(`select pay_date from purchase_orders where id=$1`, [o2])).pay_date === null);
ok('repetido, el mismo', await enviar({ visitor_id: vB }, key2) === o2 && await pedidos() === 2);
const o3 = await enviar({});
ok('al recibir y sin visitador', Boolean(o3));
const o4 = (await one(`select public.confirm_purchase_order($1,$2,$3) id`, [E, k(), envio({})])).id;
await falla('pedido vacío', ENVIAR, [E, k(), envio({ lines: [] })], 'PEDIDO_VACIO');

console.log('— Descartar');
await q(DESCARTAR, [E, d2]); await q(DESCARTAR, [E, d2]);
ok('sale de la lista y repetir no falla', (await lista()).length === 1);
await falla('descartado ya no se envía', ENVIAR, [E, k(), envio({ draft_id: d2, draft_version: 1 })], 'ARMADO_CERRADO');
await q(DESCARTAR, [E, d1]);
ok('descartar lo enviado no lo cambia', (await mirar(`select status from purchase_order_drafts where id=$1`, [d1])).status === 'enviado');
ok('ese visitador puede empezar otro', await guardar({ id: k(), visitor_id: vA }) === 1);
await as(U.ger); await q(`update supplier_visitors set archived=true where id=$1`, [vA]); await as(U.bod);
l = await lista();
ok('si se quita el visitador, lo armado sigue sin él', l.length === 2 && l.every((x) => x.visitador === null && x.visitador_id === null), JSON.stringify(l));

console.log('— Lo acordado');
let a = (await one(ACUERDOS, [E])).l;
const de = (o) => a.find((x) => x.pedido_id === o);
ok('«al recibir» también queda acordado', de(o3) && de(o3).paga === null && de(o3).visitador === null, JSON.stringify(a));
ok('un pedido de antes no trae acuerdo', a.length === 3 && !de(o4), JSON.stringify(a));
ok('visitador, teléfono y fecha', de(o1).visitador === 'Visitador A' && de(o1).telefono === '5555' && de(o1).paga === dia(9) && de(o1).entregas.length === 0, JSON.stringify(de(o1)));
const ol = (await lineasDe(o1))[0];
const r1 = (await one(RECIBIR, [E, k(), JSON.stringify({ supplier_id: sup, location_id: tienda, order_id: o1, lines: [{ ...linea(A, 5, 6), order_line_id: ol.id }] })])).id;
a = (await one(ACUERDOS, [E])).l;
ok('al recibir, su entrega queda ligada', de(o1).entregas[0] === r1, JSON.stringify(de(o1)));
ok('se recibe como siempre', await hay(A) === 5 && await cuadra());
await q(CERRAR, [E, o2, 'no llegará']);
a = (await one(ACUERDOS, [E])).l;
ok('un pedido anulado ya no aparece', !de(o2));

console.log('— Permisos');
for (const [n, u] of [['cajero', U.caj], ['vendedor', U.ven]]) {
  await as(u);
  await falla(`${n} no arma`, GUARDAR, [E, armado({ id: k(), supplier_id: sup2 })], 'SIN_PERMISO');
  await falla(`${n} no ve lo armado`, LISTA, [E], 'SIN_PERMISO');
  await falla(`${n} no envía`, ENVIAR, [E, k(), envio({})], 'SIN_PERMISO');
  await falla(`${n} no descarta`, DESCARTAR, [E, d3], 'SIN_PERMISO');
}
await as(U.ajeno);
await falla('ajeno no ve lo armado', LISTA, [E], 'SIN_PERMISO');
await falla('ajeno no ve lo acordado', ACUERDOS, [E], 'SIN_PERMISO');
await falla('ajeno no guarda', GUARDAR, [E, armado({ id: k() })], 'SIN_PERMISO');
await as(U.owner);
await falla('desde otra empresa no se cambia', GUARDAR, [E2, armado({ id: d3, version: 1, supplier_id: supOtra })], 'ARMADO_CERRADO');
await q(DESCARTAR, [E2, d3]);
ok('ni se descarta', (await lista()).some((x) => x.id === d3));
await falla('ni se envía', ENVIAR, [E2, k(), JSON.stringify({ supplier_id: supOtra, expected_date: dia(1), lines: [linea(A, 1, 1)], draft_id: d3, draft_version: 1 })], '');
ok('sigue armándose', (await lista()).some((x) => x.id === d3));
await falla('la tabla no se lee directo', `select * from purchase_order_drafts`, [], 'permission denied');
await falla('ni se escribe', `update purchase_order_drafts set status='armando'`, [], 'permission denied');
await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;`);
for (const [n, s, p] of [['guardar', GUARDAR, [E, armado({ id: k() })]], ['ver', LISTA, [E]], ['enviar', ENVIAR, [E, k(), envio({})]], ['descartar', DESCARTAR, [E, d3]], ['acuerdos', ACUERDOS, [E]]]) await falla(`sin sesión no puede ${n}`, s, p, 'permission denied');

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
