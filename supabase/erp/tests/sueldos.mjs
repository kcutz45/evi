// =====================================================================
// sueldos.mjs — empleados y sueldos con pago por día
// PROPÓSITO: Probar 69_sueldos.sql: marcar días, pagar hoy en un paso, días
//            pendientes, adelantos, quincena y mes, anular, y que nadie sin
//            permiso vea un sueldo.
// POR QUÉ EXISTE: Mueve dinero y guarda datos privados del personal.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/sueldos.mjs <repo>/supabase/erp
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
const U = { dueno: id('a0'), gerente: id('b1'), cajero: id('c1'), vendedor: id('c2'), contador: id('c3'), otro: id('d1') };
for (const [n, u] of Object.entries(U)) await q(`insert into auth.users (id,email) values ($1,$2)`, [u, `${n}@evi.test`]);
await as(U.dueno);
const [{ id: E }] = await q(`select public.register_my_company('Tienda','abarroteria') id`);
for (const r of ['gerente', 'cajero', 'vendedor', 'contador']) await q(`select public.add_company_member($1,$2,$3)`, [E, `${r}@evi.test`, r]);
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


const EMP = `select public.save_employee($1,$2) id`, DIA = `select public.mark_employee_day($1,$2,$3::date,$4)`, PAGAR = `select public.pay_employee($1,$2,$3) id`,
  ANULAR = `select public.void_payroll_payment($1,$2,$3)`;
const { d: hoy, a: ayer, x: hace3 } = await una(`select app.gt_today()::text d, (app.gt_today()-1)::text a, (app.gt_today()-3)::text x`);
const tablero = async (e = E, f = hoy) => (await q(`select public.payroll_board($1,$2::date) j`, [e, f]))[0].j;
const de = async (n) => (await tablero()).empleados.find((x) => x.nombre === n);
const pagos = async (i) => (await q(`select public.employee_payments($1,$2) j`, [E, i]))[0].j;
const mes = async (e = E) => (await q(`select public.expenses_month($1,$2::date) j`, [e, hoy]))[0].j;
const crea = async (o) => (await q(EMP, [E, j({ pay_type: 'dia', amount: '125', ...o })]))[0].id;

console.log('\n== Empleados');
const JUAN = await crea({ name: '  Juan   Pérez ', position: 'Bodega' });
ok('se guarda con el nombre limpio', (await de('Juan Pérez'))?.puesto === 'Bodega');
await falla('no se repite', EMP, [E, j({ name: 'juan pérez', pay_type: 'dia', amount: '1' })], 'EMPLEADO_REPETIDO');
await falla('sin monto', EMP, [E, j({ name: 'Ana', pay_type: 'dia', amount: '0' })], 'SUELDO_INVALIDO');
await falla('monto mal escrito', EMP, [E, j({ name: 'Ana', pay_type: 'dia', amount: '-5' })], 'SUELDO_INVALIDO');
await falla('forma de pago que no existe', EMP, [E, j({ name: 'Ana', pay_type: 'semana', amount: '5' })], 'SUELDO_INVALIDO');

console.log('\n== Marcar y pagar hoy en un paso');
const hoyPaga = { employee_id: JUAN, kind: 'pago', money_account_id: banco, today_portion: '1', days: [hoy], base: '125.00' };
const clave = k();
const [{ id: P1 }] = await q(PAGAR, [E, clave, j(hoyPaga)]);
ok('sale del banco una sola vez aunque se repita', (await q(PAGAR, [E, clave, j(hoyPaga)]))[0].id === P1 && (await saldo(banco)) === 875, await saldo(banco));
ok('el día queda pagado', (await de('Juan Pérez')).dia_pagado === true && (await de('Juan Pérez')).dias.length === 0);
await falla('no se paga dos veces el mismo día', PAGAR, [E, k(), j(hoyPaga)], 'DIA_YA_PAGADO');
await falla('ni sin marcar nada', PAGAR, [E, k(), j({ ...hoyPaga, today_portion: undefined })], 'SUELDO_SIN_PENDIENTE');
await falla('un día pagado no se cambia', DIA, [E, JUAN, hoy, 0], 'DIA_YA_PAGADO');
let m = await mes();
ok('entra solo en Gastos como Sueldos', m.gastos.length === 1 && m.gastos[0].categoria === 'Sueldos' && m.gastos[0].descripcion === 'Sueldo — Juan Pérez' && !m.sueldos_ocultos, j(m.gastos));

console.log('\n== Días pendientes');
await q(DIA, [E, JUAN, ayer, 0.5]);
await q(DIA, [E, JUAN, hace3, 1]);
ok('se suman', (await de('Juan Pérez')).dias.map((d) => Number(d.monto)).join() === '125,62.5', j((await de('Juan Pérez')).dias));
await q(EMP, [E, j({ id: JUAN, name: 'Juan Pérez', pay_type: 'dia', amount: '150' })]);
await q(DIA, [E, JUAN, hace3, 1]);
ok('subir el sueldo no cambia lo ya trabajado', Number((await de('Juan Pérez')).dias[0].monto) === 125);
await falla('no se quita debiéndole días', EMP, [E, j({ id: JUAN, archived: true })], 'EMPLEADO_CON_DIAS');
await falla('ni cambia de forma de pago', EMP, [E, j({ id: JUAN, name: 'Juan Pérez', pay_type: 'mes', amount: '3000' })], 'EMPLEADO_CON_DIAS');
await falla('día futuro', DIA, [E, JUAN, '2999-01-01', 1], 'FECHA_INVALIDA');
await falla('parte inválida', DIA, [E, JUAN, ayer, 0.7], 'SUELDO_INVALIDO');
const dos = { employee_id: JUAN, kind: 'pago', money_account_id: banco, days: [hace3, ayer], base: '187.50' };
await falla('si la pantalla mostraba otro monto, no paga', PAGAR, [E, k(), j({ ...dos, base: '200' })], 'SUELDO_CAMBIO');
await falla('sin saldo no paga', PAGAR, [E, k(), j({ ...dos, extra: '5000' })], 'SALDO_INSUFICIENTE');
ok('y no quedó nada a medias', (await de('Juan Pérez')).dias.length === 2 && (await saldo(banco)) === 875);
await falla('cuenta de otra empresa', PAGAR, [E, k(), j({ ...dos, money_account_id: cajonAjeno })], 'CUENTA_DINERO_INVALIDA');

console.log('\n== Adelantos');
const adelanto = { employee_id: JUAN, kind: 'adelanto', money_account_id: banco, amount: '100' };
const [{ id: AD }] = await q(PAGAR, [E, k(), j(adelanto)]);
ok('sale del banco y queda por descontar', (await saldo(banco)) === 775 && Number((await de('Juan Pérez')).adelanto) === 100);
await falla('no se descuenta de más', PAGAR, [E, k(), j({ ...dos, discount: '101' })], 'ADELANTO_EXCEDIDO');
const [{ id: P2 }] = await q(PAGAR, [E, k(), j({ ...dos, extra: '20', discount: '60', note: 'Descargó camión' })]);
ok('paga días + extra − adelanto', (await saldo(banco)) === 627.5 && Number((await de('Juan Pérez')).adelanto) === 40, await saldo(banco));
const rec = (await pagos(JUAN)).find((p) => p.id === P2);
ok('el recibo lleva el detalle', Number(rec.dias) === 1.5 && rec.desde === hace3 && rec.hasta === ayer && Number(rec.total) === 147.5 && rec.cuenta === 'Banco', j(rec));
await falla('un adelanto ya descontado no se anula', ANULAR, [E, AD, 'Me equivoqué'], 'ADELANTO_YA_DESCONTADO');
ok('y el dinero sigue igual', (await saldo(banco)) === 627.5);

console.log('\n== Anular');
await falla('sin motivo', ANULAR, [E, P2, ' '], 'MOTIVO_REQUERIDO');
await q(ANULAR, [E, P2, 'Monto equivocado']);
ok('vuelve el dinero, los días y el adelanto', (await saldo(banco)) === 775 && (await de('Juan Pérez')).dias.length === 2 && Number((await de('Juan Pérez')).adelanto) === 100);
await falla('no se anula dos veces', ANULAR, [E, P2, 'Monto equivocado'], 'PAGO_YA_ANULADO');
const gastoP1 = (await una(`select expense_id g from payroll_payments where id=$1`, [P1])).g;
await q(`select public.void_expense($1,$2,$3)`, [E, gastoP1, 'Desde Gastos']);
ok('anularlo desde Gastos también libera el día', (await pagos(JUAN)).find((p) => p.id === P1).anulado && (await de('Juan Pérez')).dias.length === 3 && (await saldo(banco)) === 900, await saldo(banco));
await q(PAGAR, [E, k(), j({ ...adelanto, amount: '300' })]);
const [{ id: P0 }] = await q(PAGAR, [E, k(), j({ ...dos, days: [hace3, ayer, hoy], base: '312.50', discount: '312.50', money_account_id: null })]);
ok('si el adelanto cubre todo, no sale dinero', (await saldo(banco)) === 600 && Number((await de('Juan Pérez')).adelanto) === 87.5, j([await saldo(banco), (await de('Juan Pérez')).adelanto]));
await q(ANULAR, [E, P0, 'Prueba de cero']);
ok('y también se puede anular', (await de('Juan Pérez')).dias.length === 3 && Number((await de('Juan Pérez')).adelanto) === 400);

console.log('\n== Quincena y mes');
const p = async (t, f) => { const r = await una(`select desde::text d, hasta::text h from app.pay_period($1,$2::date)`, [t, f]); return `${r.d} ${r.h}`; };
ok('los períodos cortan bien', (await p('quincena', '2027-02-15')) === '2027-02-01 2027-02-15' && (await p('quincena', '2027-02-16')) === '2027-02-16 2027-02-28' && (await p('mes', '2026-12-31')) === '2026-12-01 2026-12-31');
const MARTA = await crea({ name: 'Marta', pay_type: 'quincena', amount: '200' });
const per = (await de('Marta')).periodo;
await falla('no se le marcan días', DIA, [E, MARTA, hoy, 1], 'EMPLEADO_INVALIDO');
const quinc = { employee_id: MARTA, kind: 'pago', money_account_id: banco, period_from: per.desde, base: '200' };
await falla('otro período no', PAGAR, [E, k(), j({ ...quinc, period_from: '2020-01-01' })], 'SUELDO_CAMBIO');
await q(PAGAR, [E, k(), j(quinc)]);
ok('se paga una vez y queda al día', (await saldo(banco)) === 400 && (await de('Marta')).periodo === null);
await falla('no se repite', PAGAR, [E, k(), j(quinc)], 'SUELDO_SIN_PENDIENTE');
await q(EMP, [E, j({ id: MARTA, name: 'Marta', pay_type: 'mes', amount: '400' })]);
ok('pasar a mes no cobra otra vez lo pagado', (await de('Marta')).periodo === null);

console.log('\n== Efectivo de un turno abierto');
await as(U.cajero);
const [{ id: T }] = await q(`select public.open_cash_session($1,$2,$3) id`, [E, caja, j({ 100: 3 })]);
await as(U.dueno);
await q(PAGAR, [E, k(), j({ ...dos, days: [hoy], base: '125', money_account_id: cajon })]);
ok('el turno lo cuenta', (await esperado(T)) === 175, await esperado(T));

console.log('\n== Quién ve qué');
const privado = /Juan|Marta|125|187/;
await as(U.gerente);
let t = await tablero();
ok('el Gerente ve a quién marcar, sin montos', !t.paga && t.empleados.length === 2 && t.empleados.every((x) => x.monto === undefined && x.dias === undefined) && t.cuentas.length === 0 && t.pagado_mes === null, j(t));
await q(DIA, [E, JUAN, ayer, 1]);
ok('y marca días', (await tablero(E, ayer)).empleados[0].parte === 1);
for (const [n, s, x] of [['no crea empleados', EMP, [E, j({ name: 'Yo', pay_type: 'dia', amount: '9' })]], ['no paga', PAGAR, [E, k(), j(dos)]], ['no ve pagos', `select public.employee_payments($1,$2)`, [E, JUAN]]]) await falla(`el Gerente ${n}`, s, x, 'SIN_PERMISO');
await falla('ni anula', ANULAR, [E, P1, 'Porque sí'], 'SOLO_DUENO');
for (const r of ['gerente', 'contador', 'cajero', 'vendedor']) {
  await as(U[r]);
  for (const tabla of ['employees', 'employee_days', 'payroll_payments']) await falla(`${r}: ${tabla} cerrada`, `select * from ${tabla}`, [], 'permission denied');
  ok(`${r}: no ve sueldos en los gastos`, (await q(`select * from expenses`)).length === 0);
  const visto = [];
  for (const tabla of ['audit_log', 'ledger_entries', 'cash_movements']) visto.push(...await q(`select * from ${tabla}`));
  ok(`${r}: el nombre no aparece en bitácora, libro ni caja`, !/Juan|Marta/.test(j(visto)));
  ok(`${r}: la bitácora no trae montos`, !privado.test(j((await q(`select before, after from audit_log where entity in ('employees','payroll_payments')`)))));
}
await as(U.gerente);
m = await mes();
ok('el total de Gastos avisa que faltan los sueldos', m.sueldos_ocultos === true && m.gastos.length === 0 && m.sin_clasificar.length === 0, j(m.sin_clasificar));
await as(U.cajero);
await falla('el Cajero no abre Sueldos', `select public.payroll_board($1,current_date)`, [E], 'SIN_PERMISO');
await as(U.dueno);
await q(`select public.set_member_permission($1,$2,'sueldo.pagar',true)`, [E, U.gerente]);
await as(U.gerente);
ok('con permiso del Dueño, el Gerente paga', (await tablero()).paga && Boolean((await q(PAGAR, [E, k(), j({ ...adelanto, amount: '10' })]))[0].id));

console.log('\n== Otra empresa');
await as(U.otro);
await falla('no ve', `select public.payroll_board($1,current_date)`, [E], 'SIN_PERMISO');
await falla('no marca', DIA, [E, JUAN, ayer, 1], 'SIN_PERMISO');
await falla('ni desde la suya toca empleados ajenos', DIA, [E2, JUAN, ayer, 1], 'EMPLEADO_INVALIDO');
await falla('ni los edita', EMP, [E2, j({ id: JUAN, name: 'X1', pay_type: 'dia', amount: '1' })], 'EMPLEADO_INVALIDO');
await falla('ni les paga', PAGAR, [E2, k(), j({ ...adelanto, money_account_id: cajonAjeno })], 'EMPLEADO_INVALIDO');
ok('ni ve sus pagos', (await q(`select public.employee_payments($1,$2) j`, [E2, JUAN]))[0].j.length === 0);
await falla('ni los anula', ANULAR, [E2, P2, 'Porque sí'], 'SUELDO_INVALIDO');
ok('y la suya empieza vacía', (await tablero(E2)).empleados.length === 0);
await as(null, 'anon');
await falla('sin sesión no', PAGAR, [E, k(), j(dos)], 'permission denied');

console.log('\n== El libro cuadra y se puede volver a correr');
await as(null);
const malos = await q(`select entry_id from ledger_lines group by entry_id having sum(debit)<>sum(credit)`);
const suma = async (s) => Number((await q(s, [E]))[0].n);
ok('cada asiento cuadra', malos.length === 0);
ok('gastos = libro', (await suma(`select sum(amount) n from expenses where company_id=$1 and status='confirmado'`)) === (await suma(`select sum(l.debit-l.credit) n from ledger_lines l join ledger_accounts a on a.id=l.account_id where a.company_id=$1 and a.system_key='gastos_varios'`)));
ok('pagos de sueldo = gastos de sueldo', (await suma(`select sum(total) n from payroll_payments where company_id=$1 and status='confirmado'`)) === (await suma(`select sum(amount) n from expenses where company_id=$1 and payroll and status='confirmado'`)));
await db.exec(leer('69_sueldos.sql'));
await db.exec(leer('70_entrada_salida.sql'));
await db.exec(leer('71_ubicacion_precisa.sql'));
await as(U.dueno);
ok('volver a correrlo no cambia nada', (await tablero()).empleados.length === 2);

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
