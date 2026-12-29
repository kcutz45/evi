// =====================================================================
// compra_en_ruta.mjs — comprar hoy y recibir después
// PROPÓSITO: Probar 60_compra_en_ruta.sql: libro, inventario, pagos,
//            permisos, faltantes, reintentos y anulaciones.
// POR QUÉ EXISTE: Mueve dinero antes que mercadería: se prueba antes de aplicarlo.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/compra_en_ruta.mjs <repo>/supabase/erp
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
await correr('60_compra_en_ruta.sql');   // se puede volver a correr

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

console.log('\n== Realizar una compra');
const k1 = k(), p1 = compra([linea(A, 10, 4, [{ presentation_id: A.u, variant_id: A.v, quantity: 1 }]), linea(J, 5, 8)], { subtotal: 80, vat: 9.6, total: 89.6 });
const f1 = (await one(COMPRAR, [E, k1, p1])).id, o1 = await pedidoDe(f1);
ok('el pedido queda ligado y por recibir', o1.status === 'confirmada' && o1.number.startsWith('PE'));
ok('no entra al inventario', (await hay(A)) === 0 && (await cuenta('inventario')) === 0);
ok('queda la deuda y lo pagado por llegar', (await cuenta('cxp')) === -89.6 && (await cuenta('recepciones_por_facturar')) === 80 && (await cuenta('iva_credito')) === 9.6);
ok('reintentar no la repite', (await one(COMPRAR, [E, k1, p1])).id === f1 && Number((await mirar(`select count(*) n from purchase_orders where company_id=$1`, [E])).n) === 1);
await falla('la misma clave con otro contenido', COMPRAR, [E, k1, compra([linea(A, 1, 4)], { subtotal: 4, vat: 0, total: 4 })], 'CLAVE_REUTILIZADA');
await falla('totales que no cuadran', COMPRAR, [E, k(), compra([linea(A, 1, 4)], { subtotal: 4, vat: 0, total: 5 })], 'TOTALES_NO_CUADRAN');
await falla('sin productos', COMPRAR, [E, k(), compra([], { subtotal: 4, vat: 0, total: 4 })], 'PEDIDO_VACIO');
await falla('fecha futura', COMPRAR, [E, k(), compra([linea(A, 1, 4)], { subtotal: 4, vat: 0, total: 4, invoice_date: dia(2), due_date: dia(3) })], 'FECHA_INVALIDA');
await falla('sin tipo de documento', COMPRAR, [E, k(), compra([linea(A, 1, 4)], { subtotal: 4, vat: 0, total: 4, doc_kind: null })], 'DOCUMENTO_INVALIDO');
const num = (await mirar(`select fel_number n from supplier_invoices where id=$1`, [f1])).n;
await falla('factura repetida', COMPRAR, [E, k(), compra([linea(A, 1, 4)], { subtotal: 4, vat: 0, total: 4, fel_number: num })], 'FACTURA_DUPLICADA');
ok('lo que falla no deja pedidos sueltos', Number((await mirar(`select count(*) n from purchase_orders where company_id=$1`, [E])).n) === 1);

console.log('\n== Pago antes de recibir');
const cajaDinero = (await one(`select public.create_money_account($1,$2) id`, [E, JSON.stringify({ kind: 'banco', name: 'Banco de prueba', opening_balance: 500 })])).id;
const PAGAR = `select public.pay_supplier($1,$2,$3) id`;
const pago = (monto) => JSON.stringify({ supplier_id: sup, amount: String(monto), method: 'transferencia', reference: 'T-1', money_account_id: cajaDinero, allocations: [{ document_id: f1, amount: String(monto) }] });
await one(PAGAR, [E, k(), pago(50)]);
const fp = await mirar(`select * from supplier_invoices where id=$1`, [f1]);
ok('se puede pagar en camino', fp.payment_status === 'parcial' && Number(fp.amount_paid) === 50 && (await cuenta('cxp')) === -39.6);

console.log('\n== Revisar al llegar');
const l1 = await lineasDe(o1.id), bonoA = l1.find((x) => x.is_bonus), lA = l1.find((x) => !x.is_bonus && x.variant_id === A.v), lJ = l1.find((x) => x.variant_id === J.v);
await falla('no se recibe por la puerta normal', RECIBIR, [E, k(), JSON.stringify({ supplier_id: sup, location_id: bodega, order_id: o1.id, lines: [linea(A, 1, 1)] })], 'COMPRA_EN_RUTA');
await as(U.ven);
await falla('el vendedor no revisa', REVISAR, [E, k(), rev(o1.id, [{ order_line_id: lA.id, quantity: 1 }])], 'SIN_PERMISO');
await falla('el vendedor no compra', COMPRAR, [E, k(), p1], 'SIN_PERMISO');
await as(U.ajeno);
await falla('alguien de afuera no revisa', REVISAR, [E, k(), rev(o1.id, [{ order_line_id: lA.id, quantity: 1 }])], 'SIN_PERMISO');
await as(U.caj);
await falla('el cajero no compra', COMPRAR, [E, k(), p1], 'SIN_PERMISO');
await falla('el cajero no recibe sin pedido', RECIBIR, [E, k(), JSON.stringify({ supplier_id: sup, location_id: bodega, lines: [linea(A, 1, 1)] })], 'SIN_PERMISO');
await falla('no llega más de lo comprado', REVISAR, [E, k(), rev(o1.id, [{ order_line_id: lA.id, quantity: 6 }, { order_line_id: lA.id, quantity: 5 }])], 'LLEGO_DE_MAS');
await falla('cantidad en cero o negativa', REVISAR, [E, k(), rev(o1.id, [{ order_line_id: lA.id, quantity: 0 }])], 'LINEA_PEDIDO_INVALIDA');
await falla('sin cantidad', REVISAR, [E, k(), rev(o1.id, [{ order_line_id: lA.id }])], 'LINEA_PEDIDO_INVALIDA');
await falla('línea de otro pedido', REVISAR, [E, k(), rev(o1.id, [{ order_line_id: k(), quantity: 1 }])], 'LINEA_PEDIDO_INVALIDA');
await falla('sin líneas', REVISAR, [E, k(), rev(o1.id, [])], 'RECEPCION_VACIA');
await falla('desde otra empresa', REVISAR, [E2, k(), rev(o1.id, [{ order_line_id: lA.id, quantity: 1 }])], 'SIN_PERMISO');
const kr = k(), pr = rev(o1.id, [{ order_line_id: lA.id, quantity: 8, unit_cost: 999 }, { order_line_id: bonoA.id, quantity: 1 }]);
const r1 = (await one(REVISAR, [E, kr, pr])).id;
ok('entra lo que llegó, con el costo de la compra', (await hay(A)) === 9 && (await cuenta('inventario')) === 32);
ok('reintentar no la repite', (await one(REVISAR, [E, kr, pr])).id === r1 && (await hay(A)) === 9);
ok('lo que falta sigue por recibir', (await pedidoDe(f1)).status === 'recibida_parcial' && (await cuenta('recepciones_por_facturar')) === 48);
const quien = await mirar(`select r.confirmed_by c, o.created_by b from purchase_receipts r join purchase_orders o on o.id=r.order_id where r.id=$1`, [r1]);
ok('queda quién compró y quién revisó', quien.c === U.caj && quien.b === U.owner);
ok('la entrega queda ligada a su compra', Number((await mirar(`select count(*) n from supplier_invoice_receipts where invoice_id=$1`, [f1])).n) === 1);
await falla('el cajero no da por perdido lo que falta', CERRAR, [E, o1.id, 'no va a llegar'], 'SIN_PERMISO');
await one(REVISAR, [E, k(), rev(o1.id, [{ order_line_id: lA.id, quantity: 2 }, { order_line_id: lJ.id, quantity: 2, lot_code: 'L1', expiry_date: dia(30) }, { order_line_id: lJ.id, quantity: 3, lot_code: 'L2', expiry_date: dia(60) }])]);
ok('con todo adentro no queda nada por llegar', (await pedidoDe(f1)).status === 'recibida' && (await cuenta('recepciones_por_facturar')) === 0 && (await cuenta('inventario')) === 80);
await falla('ya no se recibe otra vez', REVISAR, [E, k(), rev(o1.id, [{ order_line_id: lA.id, quantity: 1 }])], 'ENTREGA_CERRADA');
ok('recibir no cambia la deuda', (await cuenta('cxp')) === -39.6);

console.log('\n== Lo que no llega');
await as(U.ger);
const nueva = async (lines, total, extra) => { const f = (await one(COMPRAR, [E, k(), compra(lines, { subtotal: total, vat: 0, total, ...extra })])).id; return { f, o: await pedidoDe(f) }; };
const c2 = await nueva([linea(A, 10, 4)], 40);
await falla('si no llegó nada, se anula la compra', CERRAR, [E, c2.o.id, 'no va a llegar'], 'COMPRA_SIN_LLEGAR');
await one(REVISAR, [E, k(), rev(c2.o.id, [{ order_line_id: (await lineasDe(c2.o.id))[0].id, quantity: 7 }])]);
await one(CERRAR, [E, c2.o.id, 'el camión perdió tres']);
ok('lo que falta queda como pérdida', (await cuenta('perdidas_inventario')) === 12 && (await cuenta('recepciones_por_facturar')) === 0 && (await pedidoDe(c2.f)).status === 'cerrada');
await as(U.owner);
await one(ANULAR, [E, c2.f, 'se anotó por error', false]);
ok('anularla devuelve todo', (await cuenta('perdidas_inventario')) === 0 && (await cuenta('recepciones_por_facturar')) === 0 && (await cuenta('cxp')) === -39.6 && (await cuenta('inventario')) === 80);

console.log('\n== Anular en camino y con entregas');
const c3 = await nueva([linea(A, 10, 4)], 40);
await one(ANULAR, [E, c3.f, 'el proveedor devolvió el dinero', true]);
ok('anular en camino cierra el pedido', (await pedidoDe(c3.f)).status === 'anulada' && (await cuenta('recepciones_por_facturar')) === 0 && (await cuenta('cxp')) === -39.6);
await falla('y ya no se recibe', REVISAR, [E, k(), rev(c3.o.id, [{ order_line_id: (await lineasDe(c3.o.id))[0].id, quantity: 1 }])], 'ENTREGA_CERRADA');
const c4 = await nueva([linea(A, 10, 4)], 40);
await one(REVISAR, [E, k(), rev(c4.o.id, [{ order_line_id: (await lineasDe(c4.o.id))[0].id, quantity: 6 }])]);
await one(ANULAR, [E, c4.f, 'precio equivocado', true]);
ok('si la mercadería se queda, queda sin facturar', (await cuenta('recepciones_por_facturar')) === -24 && (await cuenta('inventario')) === 104 && (await pedidoDe(c4.f)).status === 'cerrada');

const c6 = await nueva([linea(A, 5, 4)], 20);
await one(PAGAR, [E, k(), JSON.stringify({ supplier_id: sup, amount: '20', method: 'transferencia', reference: 'T-2', money_account_id: cajaDinero, allocations: [{ document_id: c6.f, amount: '20' }] })]);
const v6 = (await one(ANULAR, [E, c6.f, 'nunca salió el camión', true])).r;
ok('anular una pagada devuelve el dinero', Number(v6.monto_devuelto) === 20 && (await cuenta('cxp')) === -39.6);

console.log('\n== Redondeos y documentos');
const antes = await cuenta('recepciones_por_facturar');
const c5 = await nueva([linea(A, 3, 3.3333)], 10, { doc_kind: 'sin_documento', fel_series: '', fel_number: '' });
ok('sin documento usa el número del pedido', (await mirar(`select fel_number n from supplier_invoices where id=$1`, [c5.f])).n === c5.o.number);
const l5 = (await lineasDe(c5.o.id))[0].id;
for (let i = 0; i < 3; i++) await one(REVISAR, [E, k(), rev(c5.o.id, [{ order_line_id: l5, quantity: 1 }])]);
ok('los centavos no se quedan pegados', Math.abs((await cuenta('recepciones_por_facturar')) - antes) < 0.001, String(await cuenta('recepciones_por_facturar')));

console.log('\n== Seguimiento');
await as(null);
for (const u of Object.values(U)) await q(`insert into user_profiles(id, full_name) values ($1,$2) on conflict (id) do update set full_name=excluded.full_name`, [u, 'Persona ' + u.slice(-2)]);
const VER = `select public.purchase_order_tracking($1) r`;
const suyo = async (u) => { await as(u); const r = (await one(VER, [E])).r; return r.find((x) => x.pedido_id === o1.id); };
const tc = await suyo(U.caj);
ok('el cajero ve quién compró y quién revisó', tc.compro === 'Persona ' + U.owner.slice(-2) && tc.revisaron === 'Persona ' + U.caj.slice(-2));
ok('y cuánto se ha pagado', Number(tc.pagado) === 50 && Number(tc.total) === 89.6 && tc.compra_id === f1);
const tv = await suyo(U.ven);
ok('el vendedor no ve los nombres', tv.compro === null && tv.revisaron === null);
await as(U.ajeno);
await falla('alguien de afuera no ve nada', VER, [E], 'SIN_PERMISO');
await as(U.owner);

console.log('\n== Los pedidos de siempre');
const pn = (await one(`select public.confirm_purchase_order($1,$2,$3) id`, [E, k(), JSON.stringify({ supplier_id: sup, expected_date: dia(1), lines: [linea(A, 4, 5)] })])).id;
const ln = (await lineasDe(pn))[0].id;
await one(RECIBIR, [E, k(), JSON.stringify({ supplier_id: sup, location_id: tienda, order_id: pn, lines: [{ ...linea(A, 1, 5.5), order_line_id: ln }] })]);
await as(U.caj);
const rn = (await one(REVISAR, [E, k(), rev(pn, [{ order_line_id: ln, quantity: 1 }], tienda)])).id;
ok('el cajero también revisa un pedido, sin factura', Number((await mirar(`select count(*) n from supplier_invoice_receipts where receipt_id=$1`, [rn])).n) === 0);
await as(U.owner);
await one(CERRAR, [E, pn, 'ya no lo mandan']);
ok('un pedido sin pagar se cierra sin pérdida', (await cuenta('perdidas_inventario')) === 0);
ok('todos los asientos cuadran', await cuadra());

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
