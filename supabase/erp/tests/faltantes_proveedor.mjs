// =====================================================================
// faltantes_proveedor.mjs — lo que se compró y no llegó
// PROPÓSITO: Probar 61_faltantes_proveedor.sql: rebajar deuda, saldo a
//            favor, devolución de dinero, pérdida, deshacer y permisos.
// POR QUÉ EXISTE: Mueve deuda, IVA y caja: se prueba antes de aplicarlo.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/faltantes_proveedor.mjs <repo>/supabase/erp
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
await correr('61_faltantes_proveedor.sql');   // se puede volver a correr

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

console.log('\n== El proveedor lo descuenta: baja la deuda');
// 10 × 4 + 5 × 8 = 80, menos 8 de descuento, más 8.64 de IVA = 80.64
const inv1 = { subtotal: 80, discount: 8, vat: 8.64, total: 80.64 };
const c1 = await nueva([linea(A, 10, 4), linea(J, 5, 8)], inv1), [a1, j1] = c1.l;
await one(REVISAR, [E, k(), rev(c1.o.id, [{ order_line_id: a1.id, quantity: 7 }, { order_line_id: j1.id, quantity: 5, lot_code: 'L1', expiry_date: dia(60) }])]);
await as(U.caj);
await falla('el cajero no resuelve el dinero', RESOLVER, [E, k(), resolver(c1.o, 'descuento', [[a1, 1]])], 'SIN_PERMISO');
await as(U.bod);
await falla('el bodeguero tampoco', RESOLVER, [E, k(), resolver(c1.o, 'perdida', [[a1, 1]])], 'SIN_PERMISO');
await as(U.ajeno);
await falla('ni alguien de afuera', RESOLVER, [E, k(), resolver(c1.o, 'descuento', [[a1, 1]])], 'SIN_PERMISO');
await as(U.ger);
await falla('más de lo que falta', RESOLVER, [E, k(), resolver(c1.o, 'descuento', [[a1, 4]])], 'FALTANTE_DE_MAS');
await falla('cantidad en cero', RESOLVER, [E, k(), resolver(c1.o, 'descuento', [[a1, 0]])], 'FALTANTE_DE_MAS');
await falla('cantidad negativa', RESOLVER, [E, k(), resolver(c1.o, 'descuento', [[a1, -1]])], 'LINEA_PEDIDO_INVALIDA');
await falla('la misma línea dos veces', RESOLVER, [E, k(), resolver(c1.o, 'descuento', [[a1, 1], [a1, 1]])], 'LINEA_PEDIDO_INVALIDA');
await falla('línea ajena', RESOLVER, [E, k(), resolver(c1.o, 'descuento', [[{ id: k() }, 1]])], 'LINEA_PEDIDO_INVALIDA');
await falla('sin líneas', RESOLVER, [E, k(), resolver(c1.o, 'descuento', [])], 'FALTANTE_VACIO');
await falla('sin motivo', RESOLVER, [E, k(), resolver(c1.o, 'descuento', [[a1, 1]], { reason: 'x' })], 'MOTIVO_REQUERIDO');
await falla('forma desconocida', RESOLVER, [E, k(), resolver(c1.o, 'regalo', [[a1, 1]])], 'FALTANTE_INVALIDO');
await falla('devolver dinero que no se ha pagado', RESOLVER, [E, k(), resolver(c1.o, 'dinero', [[a1, 1]], { money_account_id: banco })], 'DEVOLUCION_MAYOR_A_LO_PAGADO');
ok('lo que falla no deja nada resuelto', num((await lineasDe(c1.o.id))[0].qty_settled) === 0 && casi(await cuenta('cxp'), -80.64));
const kr = k(), p1 = resolver(c1.o, 'descuento', [[a1, 2]], { fel_series: 'nc', fel_number: '15' });
const s1 = (await one(RESOLVER, [E, kr, p1])).id;
// 2 × 4 = 8 → 8 × 80.64 / 80 = 8.06; IVA 0.86
ok('baja la deuda con su IVA y su descuento', casi(await cuenta('cxp'), -72.58) && casi(await cuenta('iva_credito'), 7.78), `${await cuenta('cxp')} ${await cuenta('iva_credito')}`);
ok('la compra debe menos', casi(num((await doc(c1.f)).amount_paid), 8.06) && (await doc(c1.f)).payment_status === 'parcial');
ok('no es pérdida ni entra al inventario', (await cuenta('perdidas_inventario')) === 0 && (await hay(A)) === 7);
ok('reintentar no lo repite', (await one(RESOLVER, [E, kr, p1])).id === s1 && casi(await cuenta('cxp'), -72.58));
await falla('la misma clave con otro contenido', RESOLVER, [E, kr, resolver(c1.o, 'descuento', [[a1, 1]])], 'CLAVE_REUTILIZADA');
ok('lo demás sigue por recibir', (await pedidoDe(c1.f)).status === 'recibida_parcial' && casi(await cuenta('recepciones_por_facturar'), 4));
await falla('lo resuelto ya no se recibe', REVISAR, [E, k(), rev(c1.o.id, [{ order_line_id: a1.id, quantity: 2 }])], 'LLEGO_DE_MAS');
const vista = async () => (await one(VER, [E])).r;
ok('queda anotado con su nota y sin saldo libre', (await vista())[0].nota === 'NC-15' && num((await vista())[0].disponible) === 0 && (await vista())[0].se_puede_deshacer);
const seg = (await one(SEGUIR, [E])).r.find((x) => x.pedido_id === c1.o.id);
ok('el seguimiento dice qué se resolvió', num(seg.resueltas[a1.id]) === 2 && num(seg.devuelto) === 0);
await falla('no se anula una compra con descuento', ANULAR, [E, c1.f, 'se anotó por error', true], 'COMPRA_CON_NOTAS');
await one(REVISAR, [E, k(), rev(c1.o.id, [{ order_line_id: a1.id, quantity: 1 }])]);
ok('al llegar el resto se completa', (await pedidoDe(c1.f)).status === 'recibida' && casi(await cuenta('recepciones_por_facturar'), 0));

console.log('\n== Deshacer');
await falla('sin motivo', DESHACER, [E, s1, ''], 'MOTIVO_REQUERIDO');
await falla('desde otra empresa', DESHACER, [E2, s1, 'me equivoqué'], 'SIN_PERMISO');
await one(DESHACER, [E, s1, 'sí lo van a traer']);
ok('la deuda vuelve completa', casi(await cuenta('cxp'), -80.64) && casi(await cuenta('iva_credito'), 8.64) && (await doc(c1.f)).payment_status === 'pendiente');
ok('y vuelve a Por recibir', (await pedidoDe(c1.f)).status === 'recibida_parcial' && casi(await cuenta('recepciones_por_facturar'), 8));
await falla('no se deshace dos veces', DESHACER, [E, s1, 'otra vez'], 'FALTANTE_YA_DESHECHO');
await one(REVISAR, [E, k(), rev(c1.o.id, [{ order_line_id: a1.id, quantity: 2 }])]);
ok('ya se puede recibir', (await pedidoDe(c1.f)).status === 'recibida' && casi(await cuenta('recepciones_por_facturar'), 0));

console.log('\n== Saldo a favor');
await as(U.owner);
await pagar(c1.f, 80.64);
const c2 = await nueva([linea(A, 10, 4)], { subtotal: 40, vat: 0, total: 40 });
await pagar(c2.f, 30);
await one(REVISAR, [E, k(), rev(c2.o.id, [{ order_line_id: c2.l[0].id, quantity: 5 }])]);
const s2 = (await one(RESOLVER, [E, k(), resolver(c2.o, 'descuento', [[c2.l[0], 5]])])).id;
ok('primero paga lo que se debía y el resto queda a favor', (await doc(c2.f)).payment_status === 'pagada' && casi(await cuenta('cxp'), 10) && num((await vista())[0].disponible) === 10);
ok('sin nada pendiente la entrega se cierra', (await pedidoDe(c2.f)).status === 'cerrada');
const c3 = await nueva([linea(A, 5, 4)], { subtotal: 20, vat: 0, total: 20 });
const usar = (f, monto) => JSON.stringify({ invoice_id: f, amount: String(monto) });
await falla('no se usa más saldo del que hay', USAR, [E, k(), usar(c3.f, 10.01)], 'SALDO_INSUFICIENTE_PROVEEDOR');
await falla('ni más de lo que se debe', USAR, [E, k(), usar(c3.f, 21)], 'PAGO_MAYOR_A_LA_DEUDA');
await falla('ni montos negativos', USAR, [E, k(), usar(c3.f, -5)], 'PAGO_INVALIDO');
const sup2 = (await one(`insert into suppliers (company_id,nit,name) values ($1,'222222','Otro') returning id`, [E])).id;
const otra = (await one(COMPRAR, [E, k(), compra([linea(A, 5, 4)], { subtotal: 20, vat: 0, total: 20 }, { supplier_id: sup2 })])).id;
await falla('el saldo es de un solo proveedor', USAR, [E, k(), usar(otra, 5)], 'SALDO_INSUFICIENTE_PROVEEDOR');
await as(U.ven);
await falla('el vendedor no lo usa', USAR, [E, k(), usar(c3.f, 5)], 'SIN_PERMISO');
await falla('ni ve los faltantes', VER, [E], 'SIN_PERMISO');
await as(U.owner);
const antesCxp = await cuenta('cxp'), ku = k();
await one(USAR, [E, ku, usar(c3.f, 8)]); await one(USAR, [E, ku, usar(c3.f, 8)]);
ok('usar saldo no mueve el libro ni se repite', casi(await cuenta('cxp'), antesCxp) && num((await doc(c3.f)).amount_paid) === 8 && num((await vista())[0].disponible) === 2);
await falla('no se deshace un saldo ya usado', DESHACER, [E, s2, 'me equivoqué'], 'SALDO_YA_USADO');
await one(ANULAR, [E, c3.f, 'se anotó por error', true]);
ok('anular la compra que lo usó devuelve el saldo', num((await vista())[0].disponible) === 10);
await one(DESHACER, [E, s2, 'sí lo van a traer']);
ok('ahora sí se deshace', (await pedidoDe(c2.f)).status === 'recibida_parcial' && num((await doc(c2.f)).amount_paid) === 30 && (await doc(c2.f)).payment_status === 'parcial');
await one(ANULAR, [E, otra, 'limpieza de prueba', true]);

console.log('\n== Devuelve el dinero');
const enBanco = async () => num((await mirar(`select sum(debit-credit) n from ledger_lines where money_account_id=$1`, [banco])).n);
const b0 = await enBanco();
await falla('más de lo pagado', RESOLVER, [E, k(), resolver(c2.o, 'dinero', [[c2.l[0], 5]], { money_account_id: k() })], 'CUENTA_INVALIDA');
const s3 = (await one(RESOLVER, [E, k(), resolver(c2.o, 'dinero', [[c2.l[0], 2]], { money_account_id: banco })])).id;
ok('entra al banco', casi((await enBanco()) - b0, 8) && num((await doc(c2.f)).amount_paid) === 30);
ok('queda en los movimientos del banco', num((await mirar(`select count(*) n from money_movements where reason='devolucion_proveedor' and direction='entra' and amount=8`)).n) === 1);
const pagoC2 = (await mirar(`select payment_id id from payment_allocations where supplier_invoice_id=$1`, [c2.f])).id;
await falla('el pago ya no se anula', `select public.void_supplier_payment($1,$2,$3)`, [E, pagoC2, 'error de dedo'], 'PAGO_CON_DEVOLUCION');
await one(DESHACER, [E, s3, 'no lo depositaron']);
ok('deshacerlo lo saca', casi(await enBanco(), b0));
const turno = (await one(`select public.open_cash_session($1,$2,$3) id`, [E, caja1, JSON.stringify({ 100: 1 })])).id;
const espera = async () => num((await mirar(`select app.session_expected($1) n`, [turno])).n);
await as(U.ger);
await falla('efectivo a un turno de otra persona', RESOLVER, [E, k(), resolver(c2.o, 'dinero', [[c2.l[0], 1]], { money_account_id: cajon })], 'CAJA_DE_OTRO');
await as(U.owner);
const s4 = (await one(RESOLVER, [E, k(), resolver(c2.o, 'dinero', [[c2.l[0], 3]], { money_account_id: cajon })])).id;
ok('el efectivo entra al turno', (await espera()) === 112);
await one(DESHACER, [E, s4, 'me equivoqué']);
ok('y sale al deshacerlo', (await espera()) === 100);
const s5 = (await one(RESOLVER, [E, k(), resolver(c2.o, 'dinero', [[c2.l[0], 1]], { money_account_id: cajon })])).id;
await as(null); await q(`update cash_sessions set status='cerrada', closed_at=now() where id=$1`, [turno]).catch((e) => ok('cerrar turno de prueba', false, e.message)); await as(U.owner);
await falla('con el turno cerrado no se deshace', DESHACER, [E, s5, 'me equivoqué'], 'TURNO_CERRADO');
await falla('ni se anula la compra', ANULAR, [E, c2.f, 'se anotó por error', true], 'COMPRA_CON_NOTAS');

console.log('\n== No lo repone y casos mezclados');
await one(RESOLVER, [E, k(), resolver(c2.o, 'perdida', [[c2.l[0], 1]])]);
ok('la pérdida no toca la deuda', (await cuenta('perdidas_inventario')) === 4 && num((await doc(c2.f)).amount_paid) === 30);
await one(`select public.close_purchase_order($1,$2,$3) id`, [E, c2.o.id, 'ya no llegan los demás']);
ok('cerrar de una vez pierde solo lo que quedaba', (await cuenta('perdidas_inventario')) === 16 && casi(await cuenta('recepciones_por_facturar'), 0));
await falla('cerrada no se resuelve otra vez', RESOLVER, [E, k(), resolver(c2.o, 'perdida', [[c2.l[0], 1]])], 'ENTREGA_CERRADA');
const c4 = await nueva([linea(A, 4, 5, [{ presentation_id: A.u, variant_id: A.v, quantity: 1 }])], { subtotal: 20, vat: 0, total: 20 });
const pag = c4.l.find((x) => !x.is_bonus), bon = c4.l.find((x) => x.is_bonus);
await falla('una bonificación no vale dinero', RESOLVER, [E, k(), resolver(c4.o, 'descuento', [[bon, 1]])], 'FALTANTE_SIN_VALOR');
const s6 = (await one(RESOLVER, [E, k(), resolver(c4.o, 'perdida', [[pag, 4], [bon, 1]])])).id;
ok('todo perdido cierra la entrega', (await pedidoDe(c4.f)).status === 'cerrada' && (await cuenta('perdidas_inventario')) === 36);
await one(ANULAR, [E, c4.f, 'se anotó por error', true]);
ok('anular la compra devuelve la pérdida', (await cuenta('perdidas_inventario')) === 16 && casi(await cuenta('recepciones_por_facturar'), 0));
ok('y ya no se puede deshacer aparte', (await vista()).find((x) => x.id === s6).anulado === true);

console.log('\n== Redondeos');
const cxp0 = await cuenta('cxp'), iva0 = await cuenta('iva_credito');
const c5 = await nueva([linea(A, 3, 3.3333)], { subtotal: 10, vat: 1.2, total: 11.2 });
const partes = [];
for (let i = 0; i < 3; i++) partes.push((await one(RESOLVER, [E, k(), resolver(c5.o, 'descuento', [[c5.l[0], 1]])])).id);
ok('en tres partes no queda nada pegado', casi(await cuenta('recepciones_por_facturar'), 0) && (await doc(c5.f)).payment_status !== 'pendiente' && num((await doc(c5.f)).amount_paid) <= 11.2, `${await cuenta('cxp')} ${cxp0} ${(await doc(c5.f)).amount_paid}`);
ok('la deuda queda en menos de dos centavos', Math.abs((await cuenta('cxp')) - cxp0) < 0.02 && Math.abs((await cuenta('iva_credito')) - iva0) < 0.02);
await one(DESHACER, [E, partes[1], 'una sí llegó']);
ok('deshacer una abre solo esa', (await pedidoDe(c5.f)).status === 'confirmada' && casi(await cuenta('recepciones_por_facturar'), 3.33) , String(await cuenta('recepciones_por_facturar')));
await one(REVISAR, [E, k(), rev(c5.o.id, [{ order_line_id: c5.l[0].id, quantity: 1 }])]);
ok('y se recibe normal', (await pedidoDe(c5.f)).status === 'recibida' && casi(await cuenta('recepciones_por_facturar'), 0), String(await cuenta('recepciones_por_facturar')));

console.log('\n== Seguridad');
for (const t of ['purchase_shortages', 'purchase_shortage_lines', 'supplier_credit_applications']) await falla(`${t} no se lee directo`, `select * from ${t}`, [], 'permission denied');
await falla('las funciones internas están cerradas', `select app.shortage_session($1,$2)`, [E, banco], 'permission denied');
ok('todos los asientos cuadran', await cuadra());

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
