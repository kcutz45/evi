// =====================================================================
// dinero_seguro.mjs — el dinero no queda mal registrado
// PROPÓSITO: Probar 72_dinero_seguro.sql: cobros sin turno, una entrega con
//            dos compras, devoluciones de más, reintentos con otros datos y
//            movimientos en un turno que ya cerró.
// POR QUÉ EXISTE: Cada caso deja la caja o una deuda mal sin que se note.
//            PGlite no corre dos sesiones a la vez: se prueba el resultado
//            (lo que llega tarde se rechaza), no la espera del bloqueo.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/dinero_seguro.mjs <repo>/supabase/erp
//             REAL=1: sin 58 ni 64. ANTES=1: sin 72 (debe fallar).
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
// Cómo está la base real (sin 58 ni 64) y, con ANTES=1, sin 72: así se ve que las fallas existían.
const fuera = [...(process.env.REAL ? ['58', '64'] : []), ...(process.env.ANTES ? ['72'] : [])];
for (const f of fs.readdirSync(dir).filter((x) => /^\d\d_.*\.sql$/.test(x) && !x.startsWith('00') && !fuera.includes(x.slice(0, 2))).sort()) await correr(f);
if (process.env.ANTES) process.on('uncaughtException', (e) => { console.log('  ✗ se cortó:', e.message); process.exit(1); });
else await correr('72_dinero_seguro.sql');   // se puede volver a correr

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


const RESOLVER = `select public.settle_purchase_shortage($1,$2,$3) id`, DESHACER = `select public.void_purchase_shortage($1,$2,$3) id`,
  USAR = `select public.apply_supplier_credit($1,$2,$3) id`, PAGAR = `select public.pay_supplier($1,$2,$3) id`,
  VER = `select public.supplier_shortages($1) r`, SEGUIR = `select public.purchase_order_tracking($1) r`;
const banco = (await one(`select public.create_money_account($1,$2) id`, [E, JSON.stringify({ kind: 'banco', name: 'Banco de prueba', opening_balance: 5000 })])).id;
const cajon = (await one(`select id from money_accounts where company_id=$1 and name='Cajón'`, [E])).id;
const caja1 = (await one(`select id from cash_registers where company_id=$1`, [E])).id;
let ref = 0;
const pagar = (f, monto, prov = sup) => one(PAGAR, [E, k(), JSON.stringify({ supplier_id: prov, amount: String(monto), method: 'transferencia', reference: `T-${++ref}`, money_account_id: banco, allocations: [{ document_id: f, amount: String(monto) }] })]);
const nueva = async (lines, inv) => { const f = (await one(COMPRAR, [E, k(), compra(lines, inv)])).id; const o = await pedidoDe(f); return { f, o, l: await lineasDe(o.id) }; };
const resolver = (o, how, lines, extra = {}) => JSON.stringify({ order_id: o.id, how, reason: 'el camión no lo traía', lines: lines.map(([l, n]) => ({ order_line_id: l.id, quantity: n })), ...extra });
const doc = (f) => mirar(`select * from supplier_invoices where id=$1`, [f]);
const casi = (a, b) => Math.abs(a - b) < 0.001;
const num = (x) => Number(x);

const j = JSON.stringify;
// Con ANTES=1 las partes que fallan dejan otros datos: un paso normal que no se pueda no corta la prueba.
const paso = (s, p) => (process.env.ANTES ? q(s, p).catch(() => []) : q(s, p));
await as(U.owner);
const cli = (await one(`insert into customers (company_id,nit,name) values ($1,'777','Cliente') returning id`, [E])).id;

console.log('\n== Los pagos solo por sus funciones');
for (const [n, u] of [['cajero', U.caj], ['gerente', U.ger], ['dueño', U.owner]]) {
  await as(u);
  await falla(`el ${n} no llama directo a register_payment`, `select public.register_payment($1,$2,$3)`,
    [E, k(), j({ direction: 'entrante', customer_id: cli, money_account_id: cajon, method: 'efectivo', amount: 50 })], 'permission denied');
}

console.log('\n== Una entrega, una sola compra');
await as(U.owner);
const recibo = async () => (await one(RECIBIR, [E, k(), j({ supplier_id: sup, location_id: tienda, lines: [linea(A, 50, 4)] })])).id;
const FACTURAR = `select public.confirm_supplier_invoice($1,$2,$3) id`;
let nf = 900;
const factura = (r) => j({ supplier_id: sup, doc_kind: 'factura', fel_series: 'B', fel_number: String(++nf), invoice_date: dia(0), receipt_ids: r, subtotal: 200, discount: 0, vat: 0, total: 200 });
const r1 = await recibo(), r2 = await recibo();
const f1 = (await one(FACTURAR, [E, k(), factura([r1])])).id, f2 = (await one(FACTURAR, [E, k(), factura([r2])])).id;
await falla('otra compra de la misma entrega', FACTURAR, [E, k(), factura([r1])], 'RECEPCION_YA_FACTURADA');
await as(null);
const LIGAR = `insert into supplier_invoice_receipts (invoice_id, receipt_id) values ($1,$2)`;
await db.exec('begin');
await falla('ni aunque las dos hayan pasado la primera revisión', LIGAR, [f2, r1], 'RECEPCION_YA_FACTURADA');
await db.exec('rollback');
await as(U.owner);
await db.exec('reset role');   // interna: la app anula con void_purchase, que también anula la entrega
await q(`select public.void_supplier_invoice($1,$2,$3)`, [E, f2, 'se registró por error']);
await as(U.owner);
ok('con la compra anulada, la entrega se registra otra vez', !!(await one(FACTURAR, [E, k(), factura([r2])])).id);

console.log('\n== El proveedor no devuelve más dinero del que recibió');
const sinIva = (n) => ({ subtotal: n, discount: 0, vat: 0, total: n });
const c1 = await nueva([linea(A, 20, 5)], sinIva(100));
await one(RESOLVER, [E, k(), resolver(c1.o, 'descuento', [[c1.l[0], 6]])]);
ok('un descuento de Q30.00 baja la deuda sin pagar nada', num((await doc(c1.f)).amount_paid) === 30);
await falla('sin haberle pagado no hay dinero que devolver', RESOLVER, [E, k(), resolver(c1.o, 'dinero', [[c1.l[0], 2]], { money_account_id: banco })], 'DEVOLUCION_MAYOR_A_LO_PAGADO');
const p1 = (await pagar(c1.f, 20)).id;
await falla('pagó Q20.00: no devuelve Q25.00', RESOLVER, [E, k(), resolver(c1.o, 'dinero', [[c1.l[0], 5]], { money_account_id: banco })], 'DEVOLUCION_MAYOR_A_LO_PAGADO');
const b0 = (await mirar(`select app.money_available($1,$2) n`, [E, banco])).n;
const s1 = (await one(RESOLVER, [E, k(), resolver(c1.o, 'dinero', [[c1.l[0], 3]], { money_account_id: banco })])).id;
ok('Q15.00 sí', casi(num((await mirar(`select app.money_available($1,$2) n`, [E, banco])).n) - num(b0), 15));
await falla('y ya no se anula ese pago', `select public.void_supplier_payment($1,$2,$3)`, [E, p1, 'se anotó por error'], 'PAGO_CON_DEVOLUCION');

console.log('\n== Deshacer una devolución revisa el saldo');
const TRAS = `select public.register_money_movement($1,$2,$3) id`;
const libre = num((await mirar(`select app.money_available($1,$2) n`, [E, banco])).n);
const banco2 = (await one(`select public.create_money_account($1,$2) id`, [E, j({ kind: 'banco', name: 'Otro banco', opening_balance: 0 })])).id;
await q(TRAS, [E, k(), j({ account_id: banco, reason: 'traslado', to_account_id: banco2, amount: String(libre - 10) })]);
await falla('con Q10.00 en el banco no salen Q15.00', DESHACER, [E, s1, 'se anotó por error'], 'SALDO_INSUFICIENTE');
ok('y nada cambió', (await mirar(`select status from purchase_shortages where id=$1`, [s1])).status === 'confirmada' && await cuadra());
await q(TRAS, [E, k(), j({ account_id: banco2, reason: 'traslado', to_account_id: banco, amount: String(libre - 10) })]);
await paso(DESHACER, [E, s1, 'se anotó por error']);
ok('con saldo sí, y sale justo lo devuelto', casi(num((await mirar(`select app.money_available($1,$2) n`, [E, banco])).n), libre - 15));
await paso(`select public.void_supplier_payment($1,$2,$3)`, [E, p1, 'se anotó por error']);
ok('ya sin devolución, el pago se anula', num((await doc(c1.f)).amount_paid) === 30);

console.log('\n== Reintentar un pago');
const kp = k(), datos = { supplier_id: sup, amount: '50', method: 'transferencia', reference: 'R-1', money_account_id: banco, allocations: [{ document_id: f1, amount: '50' }] };
const pago = (await one(PAGAR, [E, kp, j(datos)])).id;
ok('igual: devuelve el mismo', (await one(PAGAR, [E, kp, j(datos)])).id === pago);
ok('con espacios de más en la referencia, también', (await one(PAGAR, [E, kp, j({ ...datos, reference: ' R-1 ' })])).id === pago);
await falla('con otra cuenta', PAGAR, [E, kp, j({ ...datos, money_account_id: banco2 })], 'CLAVE_REUTILIZADA');
await falla('con otra forma', PAGAR, [E, kp, j({ ...datos, method: 'cheque' })], 'CLAVE_REUTILIZADA');
await falla('con otra referencia', PAGAR, [E, kp, j({ ...datos, reference: 'R-2' })], 'CLAVE_REUTILIZADA');
ok('sigue siendo un solo pago', num((await doc(f1)).amount_paid) === 50);

console.log('\n== El turno: todo normal mientras está abierto');
const VENDER = `select public.confirm_sale($1,$2,$3) id`;
await as(U.caj);
const T = (await one(`select public.open_cash_session($1,$2,$3) id`, [E, caja1, j({ 100: 1 })])).id;
const venta = () => j({ cash_session_id: T, lines: [{ presentation_id: A.u, variant_id: A.v, quantity: 1, unit_price: 10 }], payments: [{ method: 'efectivo', amount: 10 }], expected_total: 10 });
const v1 = (await one(VENDER, [E, k(), venta()])).id, v2 = (await one(VENDER, [E, k(), venta()])).id;
await as(U.owner);
await q(`select public.void_sale($1,$2,$3)`, [E, v2, 'se cobró dos veces']);
const esperado = async () => num((await mirar(`select app.session_expected($1) n`, [T])).n);
ok('vender y anular cuadran en la caja', (await esperado()) === 110, await esperado());
await q(`update customers set credit_limit=500, credit_days=30 where id=$1`, [cli]);
await as(U.caj);
await q(VENDER, [E, k(), j({ cash_session_id: T, customer_id: cli, lines: [{ presentation_id: A.u, variant_id: A.v, quantity: 3, unit_price: 10 }], payments: [], is_credit: true, expected_total: 30 })]);
ok('una venta al fiado no suma efectivo', (await esperado()) === 110, await esperado());
await q(`select public.register_customer_payment($1,$2,$3)`, [E, k(), j({ customer_id: cli, amount: '20', method: 'efectivo' })]);
ok('el abono del cliente entra al turno', (await esperado()) === 130, await esperado());
await q(`select public.close_cash_session($1,$2,$3)`, [E, T, j({ 100: 1, 20: 1, 10: 1 })]);

console.log('\n== Y nada entra cuando ya cerró');
await falla('una venta', VENDER, [E, k(), venta()], 'CAJA_CERRADA');
await as(null);
// Lo que haría una función que leyó el turno abierto justo antes del cierre.
await falla('un cobro que llegó tarde', `insert into payments (company_id,direction,customer_id,money_account_id,cash_session_id,method,amount,created_by) values ($1,'entrante',$2,$3,$4,'efectivo',5,$5)`, [E, cli, cajon, T, U.caj], 'CAJA_CERRADA');
await falla('anular un cobro ya contado', `update payments set status='anulado' where cash_session_id=$1 and status='confirmado'`, [T], 'CAJA_CERRADA');
await falla('un movimiento de efectivo', `insert into cash_movements (company_id,session_id,kind,amount,reason,counter_account_id,created_by) values ($1,$2,'salida',5,'tarde',app.account_id($1,'gastos_varios'),$3)`, [E, T, U.caj], 'CAJA_CERRADA');
ok('lo esperado no cambió', (await esperado()) === 130);

console.log('\n== Cantidades que no son un número');
await as(U.owner);
const INVENTARIO = `select public.confirm_inventory_document($1,$2,$3) id`;
const ajuste = (quantity, unit_cost) => j({ kind: 'ajuste', location_id: tienda, reason: 'conteo', lines: [{ variant_id: A.v, quantity, unit_cost }] });
const antes = await hay(A);
await falla('cantidad NaN', INVENTARIO, [E, k(), ajuste('NaN', 4)], '');
await falla('costo NaN', INVENTARIO, [E, k(), ajuste(1, 'NaN')], '');
ok('la existencia no cambió', (await hay(A)) === antes, await hay(A));
await q(INVENTARIO, [E, k(), ajuste(2, 4)]);
ok('un ajuste normal sí', (await hay(A)) === antes + 2);
ok('todos los asientos cuadran', await cuadra());

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
