// =====================================================================
// nota_credito_pendiente.mjs — la nota que el proveedor debe
// PROPÓSITO: Probar 64_nota_credito_pendiente.sql: qué notas faltan, su
//            plazo, registrarla, corregirla y permisos.
// POR QUÉ EXISTE: No debe mover deuda ni saldo al guardar el documento.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/nota_credito_pendiente.mjs <repo>/supabase/erp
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
await correr('64_nota_credito_pendiente.sql');   // se puede volver a correr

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

const NOTAS = `select public.pending_credit_notes($1) r`, NOTA = `select public.set_shortage_credit_note($1,$2,$3) id`;
const notas = async () => (await one(NOTAS, [E])).r;
const j = (o) => JSON.stringify(o);

console.log('\n== Qué notas faltan');
const cf = await nueva([linea(A, 10, 4)], { subtotal: 40, vat: 4.8, total: 44.8, invoice_date: dia(-20), due_date: dia(10) });
const s1 = (await one(RESOLVER, [E, k(), resolver(cf.o, 'descuento', [[cf.l[0], 2]])])).id;
const conNota = (await one(RESOLVER, [E, k(), resolver(cf.o, 'descuento', [[cf.l[0], 1]], { fel_series: 'nc', fel_number: '7' })])).id;
const perdida = (await one(RESOLVER, [E, k(), resolver(cf.o, 'perdida', [[cf.l[0], 1]])])).id;
await pagar(cf.f, 20);
const dinero = (await one(RESOLVER, [E, k(), resolver(cf.o, 'dinero', [[cf.l[0], 1]], { money_account_id: banco })])).id;
const cr = await nueva([linea(A, 5, 4)], { doc_kind: 'recibo', fel_series: null, subtotal: 20, vat: 0, total: 20 });
const recibo = (await one(RESOLVER, [E, k(), resolver(cr.o, 'descuento', [[cr.l[0], 1]])])).id;
let lista = await notas();
ok('faltan el descuento y el reembolso, no la que ya tiene número, la pérdida ni el recibo', lista.length === 2 && lista.every((x) => [s1, dinero].includes(x.id)), j(lista));
const esperado = (await mirar(`select ((invoice_date + interval '2 months')::date)::text d from supplier_invoices where id=$1`, [cf.f])).d;
ok('el plazo son dos meses desde la factura', lista[0].limite === esperado && lista[0].proveedor === 'Dist' && num(lista[0].monto) > 0 && lista[0].no_la_dara === false, j(lista[0]));

console.log('\n== Registrar');
const antes = [await cuenta('cxp'), await cuenta('iva_credito'), num((await doc(cf.f)).amount_paid)];
for (const [n, u] of [['cajero', U.caj], ['bodeguero', U.bod], ['vendedor', U.ven], ['de afuera', U.ajeno]]) { await as(u); await falla(`${n} no las ve`, NOTAS, [E], 'SIN_PERMISO'); await falla(`${n} no las registra`, NOTA, [E, s1, j({ fel_number: '15' })], 'SIN_PERMISO'); }
await as(U.ger);
await falla('sin número', NOTA, [E, s1, j({ fel_series: 'nc' })], 'NOTA_SIN_NUMERO');
await falla('sin nada', NOTA, [E, s1, null], 'NOTA_SIN_NUMERO');
await falla('número muy largo', NOTA, [E, s1, j({ fel_number: '1'.repeat(61) })], 'DOCUMENTO_INVALIDO');
await falla('una pérdida no lleva nota', NOTA, [E, perdida, j({ fel_number: '1' })], 'NOTA_NO_APLICA');
await falla('un recibo tampoco', NOTA, [E, recibo, j({ fel_number: '1' })], 'NOTA_NO_APLICA');
await falla('una que no existe', NOTA, [E, k(), j({ fel_number: '1' })], 'FALTANTE_INVALIDO');
await falla('no se quita un número ya registrado', NOTA, [E, conNota, j({ declined: true })], 'NOTA_YA_REGISTRADA');
await one(NOTA, [E, s1, j({ declined: true })]);
ok('la que no darán queda marcada', (await notas()).find((x) => x.id === s1).no_la_dara === true);
await one(NOTA, [E, s1, j({ fel_series: ' nc ', fel_number: ' 15 ' })]);
lista = await notas();
ok('al registrarla sale de la lista', lista.length === 1 && lista[0].id === dinero);
ok('el número se ve en el faltante', (await one(VER, [E])).r.find((x) => x.id === s1).nota === 'NC-15');
const guardada = await mirar(`select n.fel_series s, n.fel_number n, p.note_declined d from supplier_credit_notes n join purchase_shortages p on p.credit_note_id=n.id where p.id=$1`, [s1]);
ok('y también en la nota del proveedor', guardada.s === 'NC' && guardada.n === '15' && guardada.d === false);
await one(NOTA, [E, s1, j({ fel_number: '16' })]);
ok('se puede corregir', (await one(VER, [E])).r.find((x) => x.id === s1).nota === '16');
await one(NOTA, [E, dinero, j({ fel_number: '17' })]);
ok('un reembolso también la lleva', (await notas()).length === 0);
ok('no mueve deuda, IVA ni pagos', casi(await cuenta('cxp'), antes[0]) && casi(await cuenta('iva_credito'), antes[1]) && casi(num((await doc(cf.f)).amount_paid), antes[2]));
ok('cada cambio queda en auditoría', num((await mirar(`select count(*) n from audit_log where company_id=$1 and action='compra.nota_credito'`, [E])).n) === 4);
ok('los asientos cuadran', await cuadra());

console.log('\n== Al deshacer');
await as(U.owner);
const s3 = (await one(RESOLVER, [E, k(), resolver(cf.o, 'descuento', [[cf.l[0], 1]])])).id;
ok('la nueva aparece', (await notas()).length === 1);
await one(DESHACER, [E, s3, 'sí lo van a traer']);
ok('al deshacer deja de pedirse', (await notas()).length === 0);
await falla('una deshecha no se registra', NOTA, [E, s3, j({ fel_number: '1' })], 'FALTANTE_YA_DESHECHO');
await falla('desde otra empresa no existe', NOTA, [E2, s1, j({ fel_number: '1' })], 'FALTANTE_INVALIDO');
await as(null); await db.exec('set role anon');
await falla('sin sesión no se ven', NOTAS, [E], 'permission denied');

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
