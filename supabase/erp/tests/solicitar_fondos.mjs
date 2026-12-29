// =====================================================================
// solicitar_fondos.mjs — no pagar con dinero que no está, y pedirlo
// PROPÓSITO: Probar 67_solicitar_fondos.sql: el pago sin saldo se detiene,
//            el cajero pide, el Dueño elige la cuenta, el dinero se traslada
//            y el turno de caja sigue cuadrando.
// POR QUÉ EXISTE: Mueve dinero: un error descuadra la caja o los bancos.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/solicitar_fondos.mjs <repo>/supabase/erp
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
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`);
const leer = (...p) => fs.readFileSync(path.join(dir, ...p), 'utf8');
for (const f of fs.readdirSync(dir).filter((x) => /^\d\d_.*\.sql$/.test(x) && !x.startsWith('00')).sort()) {
  try { await db.exec(leer(f)); } catch (e) { console.log('ERROR en', f, e.message); process.exit(1); }
}
let pass = 0, fail = 0;
const q = async (s, p) => (await db.query(s, p)).rows;
const as = async (uid, rol = 'authenticated') => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); ${uid || rol === 'anon' ? `set role ${rol};` : ''}`);
const ok = (n, c, d = '') => { if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, d); } };
const falla = async (n, s, p, msg) => { try { await q(s, p); ok(n, false, 'no falló'); } catch (e) { ok(n, e.message.includes(msg), e.message); } };
const id = (n) => `00000000-0000-0000-0000-0000000000${n}`;
const U = { dueno: id('a0'), gerente: id('b1'), cajero: id('c1'), vendedor: id('c2'), otro: id('d1') };
for (const [n, u] of Object.entries(U)) await q(`insert into auth.users (id,email) values ($1,$2)`, [u, `${n}@evi.test`]);
await as(U.dueno);
const [{ id: E }] = await q(`select public.register_my_company('Tienda','abarroteria') id`);
for (const r of ['gerente', 'cajero', 'vendedor']) await q(`select public.add_company_member($1,$2,$3)`, [E, `${r}@evi.test`, r]);
await as(U.otro);
const [{ id: E2 }] = await q(`select public.register_my_company('Otra','otro') id`);
await as(null);
let c = 0;
const k = () => `10000000-0000-0000-0000-${String(++c).padStart(12, '0')}`;
const j = JSON.stringify;
const una = async (s, p) => { const antes = (await q(`select current_setting('request.jwt.claim.sub', true) u`))[0].u; await as(null); const r = (await q(s, p))[0]; await as(antes); return r; };
const cajon = (await q(`select id from money_accounts where company_id=$1`, [E]))[0].id;
const cajonAjeno = (await q(`select id from money_accounts where company_id=$1`, [E2]))[0].id;
const caja = (await q(`select id from cash_registers where company_id=$1`, [E]))[0].id;
const saldo = async (a) => Number((await una(`select coalesce(sum(l.debit-l.credit),0) n from ledger_lines l join money_accounts m on m.ledger_account_id=l.account_id where m.id=$1`, [a])).n);
const esperado = async (s) => Number((await una(`select app.session_expected($1) n`, [s])).n);
await as(U.dueno);
const [{ id: banco }] = await q(`select public.create_money_account($1,$2) id`, [E, j({ name: 'Banco', kind: 'banco', opening_balance: '1000' })]);
ok('el banco abre con Q1,000.00', (await saldo(banco)) === 1000, await saldo(banco));

const MOVER = `select public.register_cash_movement($1,$2,$3) id`, PEDIR = `select public.request_funds($1,$2,$3) id`, DAR = `select public.approve_funds($1,$2) id`;
console.log('\n== Caja: no sale más de lo que hay');
await as(U.cajero);
const [{ id: T }] = await q(`select public.open_cash_session($1,$2,$3) id`, [E, caja, j({ 100: 2 })]);
await falla('sacar Q300.00 de un turno con Q200.00', MOVER, [E, k(), j({ session_id: T, kind: 'salida', amount: 300, reason: 'Flete' })], 'SALDO_INSUFICIENTE: Cajón');
await falla('el mensaje no dice cuánto hay', MOVER, [E, k(), j({ session_id: T, kind: 'salida', amount: 300, reason: 'Flete' })], 'SALDO_INSUFICIENTE');
await q(MOVER, [E, k(), j({ session_id: T, kind: 'salida', amount: 50, reason: 'Hielo' })]);
ok('sacar Q50.00 sí, contando el fondo con que se abrió', (await esperado(T)) === 150);

console.log('\n== Pedir');
const pedido = { money_account_id: cajon, amount: '300.00', reason: 'Pago de flete' };
const clave = k();
const [{ id: S }] = await q(PEDIR, [E, clave, j(pedido)]);
ok('repetir el mismo envío no crea otra', (await q(PEDIR, [E, clave, j(pedido)]))[0].id === S && (await q(PEDIR, [E, k(), j(pedido)]))[0].id === S);
await falla('sin motivo', PEDIR, [E, k(), j({ ...pedido, reason: ' ' })], 'MOTIVO_REQUERIDO');
await falla('monto cero', PEDIR, [E, k(), j({ ...pedido, amount: '0' })], 'PAGO_INVALIDO');
await falla('monto mal escrito', PEDIR, [E, k(), j({ ...pedido, amount: 'NaN' })], 'PAGO_INVALIDO');
await falla('cuenta de otra empresa', PEDIR, [E, k(), j({ ...pedido, money_account_id: cajonAjeno })], 'CUENTA_DINERO_INVALIDA');
await falla('el cajero no se los entrega', DAR, [S, banco], 'SOLO_DUENO');
const lista = (await q(`select public.list_approvals($1) l`, [E]))[0].l;
ok('el cajero ve la suya con su cuenta', lista.lista.length === 1 && lista.lista[0].cuenta === 'Cajón' && lista.lista[0].tipo === 'fondos');
await as(U.vendedor);
await falla('quien no paga ni mueve efectivo no pide', PEDIR, [E, k(), j(pedido)], 'SIN_PERMISO');
await as(U.otro);
await falla('otra empresa no pide aquí', PEDIR, [E, k(), j(pedido)], 'SIN_PERMISO');
await falla('ni entrega', DAR, [S, cajonAjeno], 'SOLO_DUENO');

console.log('\n== Entregar');
await as(U.gerente);
await falla('el Gerente no entrega fondos', DAR, [S, banco], 'SOLO_DUENO');
await as(U.dueno);
ok('al Dueño le aparece en espera', (await q(`select count(*)::int n from approval_requests where company_id=$1 and status='pendiente'`, [E]))[0].n === 1);
await falla('aprobar sin elegir cuenta', `select public.decide_approval($1,true)`, [S], 'FONDOS_ELIJA_CUENTA');
await falla('de la misma cuenta', DAR, [S, cajon], 'CUENTA_DINERO_INVALIDA');
await falla('de una cuenta ajena', DAR, [S, cajonAjeno], 'CUENTA_DINERO_INVALIDA');
await q(DAR, [S, banco]);
ok('pasan Q300.00 del banco al cajón', (await saldo(banco)) === 700 && (await saldo(cajon)) === 250, `${await saldo(banco)} ${await saldo(cajon)}`);
ok('y el turno los espera al cerrar', (await esperado(T)) === 450, await esperado(T));
await falla('no se entrega dos veces', DAR, [S, banco], 'AUTORIZACION_NO_PENDIENTE');
await as(U.cajero);
await q(MOVER, [E, k(), j({ session_id: T, kind: 'salida', amount: 300, reason: 'Flete' })]);
ok('el cajero ya puede pagar', (await esperado(T)) === 150);
const [{ id: S2 }] = await q(PEDIR, [E, k(), j({ ...pedido, amount: '5000' })]);
await as(U.dueno);
await falla('no entrega más de lo que hay', DAR, [S2, banco], 'SALDO_INSUFICIENTE: Banco');
await q(`select public.decide_approval($1,false,'Mañana')`, [S2]);
ok('rechazar no mueve dinero', (await saldo(banco)) === 700);

console.log('\n== Traslados y pago a proveedor');
const TRAS = `select public.register_money_movement($1,$2,$3) id`;
await q(TRAS, [E, k(), j({ account_id: banco, reason: 'traslado', to_account_id: cajon, amount: '100' })]);
ok('un traslado del Dueño al cajón cuenta en el turno', (await esperado(T)) === 250);
await q(TRAS, [E, k(), j({ account_id: cajon, reason: 'cuadre_inicial', real_balance: '999' })]);
ok('el cuadre inicial no', (await esperado(T)) === 250);
await falla('sacar del cajón más de lo que tiene el turno', TRAS, [E, k(), j({ account_id: cajon, reason: 'traslado', to_account_id: banco, amount: '500' })], 'TURNO_NO_ALCANZA');
const DISP = `select * from public.money_account_available($1)`;
const disp = Object.fromEntries((await q(DISP, [E])).map((r) => [r.money_account_id, Number(r.available)]));
ok('lo disponible del cajón es lo del turno, y del banco, el libro', disp[cajon] === 250 && disp[banco] === 600, j(disp));
await as(U.cajero);
await falla('el cajero no ve lo disponible (cierre a ciegas)', DISP, [E], 'SIN_PERMISO');
await as(U.dueno);
const [{ id: sup }] = await q(`insert into suppliers (company_id,nit,name,credit_days) values ($1,'111','Prov',30) returning id`, [E]);
await as(null);
const [{ id: F }] = await q(`insert into supplier_invoices (company_id,supplier_id,doc_kind,fel_series,fel_number,invoice_date,due_date,status,subtotal,discount,vat,total,confirmed_at,created_by)
  values ($1,$2,'factura','A','1',app.gt_today(),app.gt_today(),'confirmada',900,0,0,900,now(),$3) returning id`, [E, sup, U.dueno]);
await as(U.dueno);
const PAGAR = `select public.pay_supplier($1,$2,$3) id`;
const pago = (monto) => j({ supplier_id: sup, amount: monto, method: 'transferencia', money_account_id: banco, reference: 'T1' });
await falla('pagar Q900.00 con Q600.00 en el banco', PAGAR, [E, k(), pago('900.00')], 'SALDO_INSUFICIENTE: Banco');
ok('no queda nada a medias', Number((await una(`select amount_paid n from supplier_invoices where id=$1`, [F])).n) === 0 && (await saldo(banco)) === 600);
const kp = k();
const [{ id: P }] = await q(PAGAR, [E, kp, pago('600.00')]);
ok('pagar justo lo que hay', (await saldo(banco)) === 0);
ok('reintentar ese pago, ya sin saldo, devuelve el mismo', (await q(PAGAR, [E, kp, pago('600.00')]))[0].id === P);
await as(U.cajero);
await q(`select public.close_cash_session($1,$2,$3)`, [E, T, j({ 100: 2, 50: 1 })]);
ok('el turno cierra sin diferencia', Number((await una(`select difference n from cash_sessions where id=$1`, [T])).n) === 0);
await as(null);
ok('todos los asientos cuadran', (await q(`select entry_id from ledger_lines group by entry_id having sum(debit)<>sum(credit)`)).length === 0);
await db.exec(leer('67_solicitar_fondos.sql'));
ok('se puede correr otra vez', true);

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
