// =====================================================================
// gastos.mjs — gastos fijos, variables y otros
// PROPÓSITO: Probar 68_gastos.sql: quién registra, de qué cuenta sale, los
//            gastos fijos y su próxima fecha, anular y lo que ve cada rol.
// POR QUÉ EXISTE: Mueve dinero: un error descuadra la caja o los bancos.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/gastos.mjs <repo>/supabase/erp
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


const GASTO = `select public.register_expense($1,$2,$3) id`, FIJO = `select public.save_recurring_expense($1,$2) id`, ANULAR = `select public.void_expense($1,$2,$3) n`;
const mes = async (e = E) => (await q(`select public.expenses_month($1, $2::date) j`, [e, hoy]))[0].j;
const hoy = (await una(`select app.gt_today()::text d`)).d;
const cat = async (n) => (await una(`select id from expense_categories where company_id=$1 and name=$2`, [E, n]))?.id;
const dia = async (id) => (await una(`select next_due::text d from recurring_expenses where id=$1`, [id])).d;

console.log('\n== Registrar');
let m = await mes();
ok('la empresa nueva trae sus categorías', m.categorias.length === 11 && m.categorias.filter((x) => x.tipo === 'fijo').length === 4, m.categorias.length);
const luz = await cat('Luz'), flete = await cat('Fletes');
const base = { category_id: flete, amount: '100.00', money_account_id: banco };
const clave = k();
const [{ id: G1 }] = await q(GASTO, [E, clave, j({ ...base, description: 'Flete de lunes', receipt: 'A-12' })]);
ok('repetir el envío no lo cobra dos veces', (await q(GASTO, [E, clave, j({ ...base, description: 'Flete de lunes', receipt: 'A-12' })]))[0].id === G1 && (await saldo(banco)) === 900, await saldo(banco));
await falla('sin saldo no se registra', GASTO, [E, k(), j({ ...base, amount: '5000' })], 'SALDO_INSUFICIENTE: Banco');
await falla('monto cero', GASTO, [E, k(), j({ ...base, amount: '0' })], 'GASTO_INVALIDO');
await falla('monto mal escrito', GASTO, [E, k(), j({ ...base, amount: 'NaN' })], 'GASTO_INVALIDO');
await falla('sin categoría', GASTO, [E, k(), j({ ...base, category_id: null })], 'CATEGORIA_INVALIDA');
await falla('fecha futura', GASTO, [E, k(), j({ ...base, expense_date: '2999-01-01' })], 'FECHA_INVALIDA');
await falla('fecha que no existe', GASTO, [E, k(), j({ ...base, expense_date: 'ayer' })], 'FECHA_INVALIDA');
await falla('cuenta de otra empresa', GASTO, [E, k(), j({ ...base, money_account_id: cajonAjeno })], 'CUENTA_DINERO_INVALIDA');
await q(GASTO, [E, k(), j({ amount: '50', money_account_id: banco, category_name: ' Publicidad ', kind: 'variable' })]);
await q(GASTO, [E, k(), j({ amount: '50', money_account_id: banco, category_name: 'publicidad', kind: 'variable' })]);
m = await mes();
ok('la categoría nueva se crea una vez', m.categorias.filter((x) => x.nombre === 'Publicidad' && x.tipo === 'variable').length === 1 && m.categorias.length === 12);
ok('sin detalle toma el nombre de la categoría', m.gastos.filter((g) => g.descripcion === 'Publicidad').length === 2);
await falla('el mismo nombre con otro tipo', GASTO, [E, k(), j({ amount: '5', money_account_id: banco, category_name: 'Publicidad', kind: 'fijo' })], 'CATEGORIA_GASTO_REPETIDA');
ok('el Dueño ve el saldo de sus cuentas', m.cuentas.length === 2 && Number(m.cuentas.find((x) => x.id === banco).saldo) === 800);

console.log('\n== Cajero: solo de su turno');
await as(U.cajero);
await falla('sin turno abierto', GASTO, [E, k(), j({ ...base, money_account_id: cajon, amount: '10' })], 'GASTO_SIN_TURNO');
const [{ id: T }] = await q(`select public.open_cash_session($1,$2,$3) id`, [E, caja, j({ 100: 2 })]);
await falla('no paga desde el banco', GASTO, [E, k(), j(base)], 'GASTO_SIN_TURNO');
const [{ id: G2 }] = await q(GASTO, [E, k(), j({ ...base, money_account_id: cajon, amount: '60', description: 'Hielo' })]);
ok('sale del turno que va a contar', (await esperado(T)) === 140, await esperado(T));
await falla('ni más de lo que hay', GASTO, [E, k(), j({ ...base, money_account_id: cajon, amount: '150' })], 'SALDO_INSUFICIENTE');
await falla('no pone otra fecha', GASTO, [E, k(), j({ ...base, money_account_id: cajon, amount: '1', expense_date: '2026-01-01' })], 'FECHA_INVALIDA');
await falla('no crea categorías', GASTO, [E, k(), j({ money_account_id: cajon, amount: '1', category_name: 'Refacción', kind: 'otro' })], 'SIN_PERMISO');
await falla('ni gastos fijos', FIJO, [E, j({ category_id: luz, amount: '300', next_due: hoy, every_months: 1 })], 'SIN_PERMISO');
await falla('ni anula', ANULAR, [E, G2, 'Me equivoqué'], 'SOLO_DUENO');
m = await mes();
ok('ve solo lo suyo, sin saldos ni fijos', m.gastos.length === 1 && m.gastos[0].id === G2 && m.cuentas.length === 1 && m.cuentas[0].saldo === undefined && !m.ve_todo && !m.administra, j(m.cuentas));
ok('tampoco leyendo la tabla', (await q(`select id from expenses`)).length === 1);
await falla('no escribe la tabla de categorías', `insert into expense_categories (company_id,name,ledger_account_id) values ($1,'x',$2)`, [E, cajon], 'permission denied');
await falla('ni lee los fijos directo', `select * from recurring_expenses`, [], 'permission denied');
await q(`select public.register_cash_movement($1,$2,$3)`, [E, k(), j({ session_id: T, kind: 'salida', amount: 15, reason: 'Pasaje' })]);
await as(U.vendedor);
await falla('el vendedor no registra', GASTO, [E, k(), j(base)], 'SIN_PERMISO');
await falla('ni los ve', `select public.expenses_month($1, current_date)`, [E], 'SIN_PERMISO');
ok('ni en la tabla', (await q(`select id from expenses`)).length === 0);
ok('ni le llegan los fijos', (await q(`select * from public.recurring_expenses_due($1,'2999-01-01')`, [E])).length === 0);

console.log('\n== Gastos fijos');
await as(U.gerente);
const [{ id: F }] = await q(FIJO, [E, j({ category_id: luz, name: 'Luz del local', amount: '300', next_due: hoy, every_months: 1 })]);
ok('aparece por pagar', (await q(`select * from public.recurring_expenses_due($1,$2)`, [E, hoy])).length === 1);
const pago = { ...base, category_id: luz, amount: '285.50', recurring_id: F, recurring_due: hoy };
const [{ id: G3 }] = await q(GASTO, [E, k(), j(pago)]);
const sig = (await una(`select app.next_due_date($1::date,1,extract(day from $1::date)::int)::text d`, [hoy])).d;
ok('se paga el monto real y pasa al mes siguiente', (await dia(F)) === sig && (await saldo(banco)) === 514.5, `${await dia(F)} ${await saldo(banco)}`);
await falla('no se paga dos veces el mismo mes', GASTO, [E, k(), j(pago)], 'GASTO_FIJO_YA_PAGADO');
await falla('ni volviendo a poner esa fecha', FIJO, [E, j({ id: F, category_id: luz, amount: '300', next_due: hoy, every_months: 1 })], 'GASTO_FIJO_YA_PAGADO');
const s = async (d, n, x) => (await una(`select app.next_due_date($1::date,$2,$3)::text d`, [d, n, x])).d;
ok('el 31 cae en el último día y luego vuelve', (await s('2027-01-31', 1, 31)) === '2027-02-28' && (await s('2027-02-28', 1, 31)) === '2027-03-31' && (await s('2026-12-15', 2, 15)) === '2027-02-15');
await falla('cada cuánto inválido', FIJO, [E, j({ category_id: luz, amount: '300', next_due: hoy, every_months: 5 })], 'GASTO_INVALIDO');
await falla('sin fecha', FIJO, [E, j({ category_id: luz, amount: '300', every_months: 1 })], 'FECHA_INVALIDA');
await falla('el Gerente no anula', ANULAR, [E, G3, 'Se repitió'], 'SOLO_DUENO');

console.log('\n== Anular');
await as(U.dueno);
await falla('sin motivo', ANULAR, [E, G3, ' '], 'MOTIVO_REQUERIDO');
await q(ANULAR, [E, G3, 'Monto equivocado']);
ok('vuelve al banco y queda por pagar', (await saldo(banco)) === 800 && (await dia(F)) === hoy, `${await saldo(banco)} ${await dia(F)}`);
await falla('no se anula dos veces', ANULAR, [E, G3, 'Monto equivocado'], 'GASTO_YA_ANULADO');
await q(GASTO, [E, k(), j({ ...pago, amount: '290' })]);
ok('se puede pagar de nuevo', (await dia(F)) === sig);
await q(ANULAR, [E, G2, 'No se compró']);
ok('el efectivo vuelve al turno abierto', (await esperado(T)) === 185 && (await saldo(cajon)) === (await esperado(T)) - 200, `${await esperado(T)} ${await saldo(cajon)}`);
const [{ id: G4 }] = await q(GASTO, [E, k(), j({ ...base, money_account_id: cajon, amount: '20' })]);
ok('el Dueño paga del cajón y el turno lo cuenta', (await esperado(T)) === 165);
m = await mes();
ok('el mes suma lo pagado y muestra lo anulado', m.gastos.filter((g) => !g.anulado).reduce((t, g) => t + Number(g.monto), 0) === 510 && m.gastos.filter((g) => g.anulado).length === 2, j(m.gastos.map((g) => g.monto)));
ok('el egreso de caja sale sin clasificar, una sola vez', m.sin_clasificar.length === 1 && Number(m.sin_clasificar[0].monto) === 15, j(m.sin_clasificar));
const libro = Number((await una(`select sum(l.debit-l.credit) n from ledger_lines l join ledger_accounts a on a.id=l.account_id where a.company_id=$1 and a.system_key='gastos_varios'`, [E])).n);
ok('y cuadra con el libro', libro === 525, libro);
await as(U.cajero);
await q(`select public.close_cash_session($1,$2,$3)`, [E, T, j({ 100: 1, 50: 1, 10: 1, 5: 1 })]);
const cierre = await una(`select expected_amount e, difference d from cash_sessions where id=$1`, [T]);
ok('el turno cierra sin diferencia', Number(cierre.e) === 165 && Number(cierre.d) === 0, j(cierre));
await as(U.dueno);
await falla('no se anula si la caja ya cerró', ANULAR, [E, G4, 'Me equivoqué'], 'TURNO_CERRADO');
await q(FIJO, [E, j({ id: F, archived: true })]);
ok('quitar un gasto fijo deja de avisar', (await mes()).fijos.length === 0 && (await mes()).gastos.length === 7, (await mes()).gastos.length);

console.log('\n== Otra empresa');
await as(U.otro);
await falla('no registra aquí', GASTO, [E, k(), j(base)], 'SIN_PERMISO');
await falla('ni ve', `select public.expenses_month($1, current_date)`, [E], 'SIN_PERMISO');
await falla('ni pregunta qué toca pagar', `select * from public.recurring_expenses_due($1,'2999-01-01')`, [E], 'SIN_PERMISO');
await falla('ni anula', ANULAR, [E, G1, 'Porque sí'], 'SOLO_DUENO');
await falla('ni usa sus categorías', GASTO, [E2, k(), j({ category_id: flete, amount: '1', money_account_id: cajonAjeno })], 'CATEGORIA_INVALIDA');
ok('y la suya empieza limpia', (await mes(E2)).gastos.length === 0 && (await mes(E2)).categorias.length === 11);
await as(null, 'anon');
await falla('sin sesión no', GASTO, [E, k(), j(base)], 'permission denied');

console.log('\n== Volver a correr el archivo');
await as(null);
await q(`update expense_categories set archived=true where company_id=$1 and name='Agua'`, [E]);
await db.exec(leer('68_gastos.sql'));
ok('no revive ni repite categorías', Number((await q(`select count(*) n from expense_categories where company_id=$1 and not archived`, [E]))[0].n) === 11);

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
