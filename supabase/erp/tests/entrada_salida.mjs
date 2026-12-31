// =====================================================================
// entrada_salida.mjs — entrada y salida del empleado, y pago por hora
// PROPÓSITO: Probar 70_entrada_salida.sql y 71_ubicacion_precisa.sql: marcar con ubicación, horas y días,
//            correcciones con motivo, recibo confirmado y lo que ve cada quien.
// POR QUÉ EXISTE: De aquí sale lo que se le paga a cada persona.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/entrada_salida.mjs <repo>/supabase/erp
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

const MARCA = `select public.register_attendance($1,$2) r`, FIJA = `select public.fix_shift($1,$2) id`, LUGAR = `select public.set_work_place($1,$2)`,
  RECIBI = `select public.confirm_payroll_receipt($1,$2)`;
const mia = async () => (await q(`select public.my_attendance($1) j`, [E]))[0].j;
// Retrocede la entrada abierta para simular horas trabajadas.
const atras = async (emp, min) => { await una(`update work_shifts set started_at = started_at - make_interval(mins => $2) where employee_id=$1 and ended_at is null returning 1`, [emp, min]); };
const AQUI = { lat: 14.6349, lng: -90.5069, accuracy: 20 }, LEJOS = { lat: 14.6449, lng: -90.5069, accuracy: 20 };

console.log('\n== Vincular');
const ANA = await crea({ name: 'Ana', user_id: U.vendedor });
await falla('un usuario no va con dos empleados', EMP, [E, j({ name: 'Otra Ana', pay_type: 'dia', amount: '1', user_id: U.vendedor })], 'USUARIO_YA_VINCULADO');
await falla('ni un usuario ajeno', EMP, [E, j({ name: 'Zoe', pay_type: 'dia', amount: '1', user_id: U.otro })], 'SUELDO_INVALIDO');
const LUIS = await crea({ name: 'Luis', pay_type: 'hora', amount: '15.50', user_id: U.cajero });
const JEFE = await crea({ name: 'Gerente', user_id: U.gerente });
await q(EMP, [E, j({ id: ANA, name: 'Ana', pay_type: 'dia', amount: '125' })]);
ok('editar sin tocar el usuario lo conserva', (await de('Ana')).usuario_id === U.vendedor && (await de('Ana')).horas_dia === 8);
await falla('jornada imposible', EMP, [E, j({ id: ANA, name: 'Ana', pay_type: 'dia', amount: '125', day_hours: '30' })], 'SUELDO_INVALIDO');

console.log('\n== Ubicación');
await as(U.vendedor);
ok('sin fijar el negocio igual se marca', (await q(MARCA, [E, j({ kind: 'entrada', ...AQUI })]))[0].r === 'sin_lugar');
await falla('el empleado no fija la ubicación', LUGAR, [E, j({ ...AQUI, radius: 150 })], 'SOLO_DUENO');
await as(U.dueno);
await falla('radio inválido', LUGAR, [E, j({ ...AQUI, radius: 99999 })], 'UBICACION_INVALIDA');
await q(LUGAR, [E, j({ ...AQUI, radius: 150 })]);
await as(U.vendedor);
ok('dentro', (await q(MARCA, [E, j({ kind: 'revision', ...AQUI })]))[0].r === 'dentro');
ok('fuera', (await q(MARCA, [E, j({ kind: 'revision', ...LEJOS })]))[0].r === 'fuera');
ok('una señal muy imprecisa no prueba nada', (await q(MARCA, [E, j({ kind: 'revision', ...LEJOS, accuracy: 99999 })]))[0].r === 'sin_ubicacion');
await as(U.dueno);
for (const r of [4, 21, 0, -5, '5.5', '']) await falla(`radio «${r}» no vale`, LUGAR, [E, j({ radius: r })], 'UBICACION_INVALIDA');
await falla('ni media ubicación', LUGAR, [E, j({ lat: 14.6, radius: 20 })], 'UBICACION_INVALIDA');
await q(LUGAR, [E, j({ radius: 20 })]);
const lugar = await una(`select lat, lng, radius from work_places where company_id=$1`, [E]);
ok('cambiar los metros no mueve el lugar', lugar.radius === 20 && lugar.lat === AQUI.lat && lugar.lng === AQUI.lng, j(lugar));
await as(U.otro);
await falla('sin lugar fijado no hay metros que cambiar', LUGAR, [E2, j({ radius: 10 })], 'UBICACION_INVALIDA');
await falla('ni los de otro negocio', LUGAR, [E, j({ radius: 5 })], 'SOLO_DUENO');
await as(U.vendedor);
// Un grado de latitud son 111,195 m.
const aMetros = async (metros, accuracy) => (await q(MARCA, [E, j({ kind: 'revision', lat: AQUI.lat + metros / 111195, lng: AQUI.lng, accuracy })]))[0].r;
ok('en el local, dentro', (await aMetros(10, 15)) === 'dentro' && (await aMetros(18, 5)) === 'dentro');
ok('el margen llega a 10 m, no más', (await aMetros(29, 10)) === 'dentro' && (await aMetros(32, 10)) === 'fuera' && (await aMetros(32, 20)) === 'sin_ubicacion');
ok('en la otra cuadra, fuera', (await aMetros(100, 20)) === 'fuera' && (await aMetros(140, 50)) === 'fuera');
ok('si la señal no alcanza para saberlo, no se afirma nada', (await aMetros(60, 45)) === 'sin_ubicacion' && (await aMetros(5, 80)) === 'sin_ubicacion');
await as(U.dueno); await q(LUGAR, [E, j({ radius: 5 })]); await as(U.vendedor);
ok('con 5 m', (await aMetros(4, 5)) === 'dentro' && (await aMetros(14, 10)) === 'dentro' && (await aMetros(20, 10)) === 'fuera');
await as(U.dueno); await q(LUGAR, [E, j({ radius: 20 })]); await as(U.vendedor);
ok('sin ubicación', (await q(MARCA, [E, j({ kind: 'revision', lat: 'NaN', lng: 'x' })]))[0].r === 'sin_ubicacion');
ok('no se guarda más de una comprobación cada 10 minutos', Number((await una(`select count(*) n from work_checks`)).n) === 1);
ok('no se guardan las coordenadas del empleado', !/14\.6/.test(j(await una(`select json_agg(c) a, (select json_agg(s) from work_shifts s) b, (select json_agg(l) from audit_log l) d from work_checks c`))));

console.log('\n== Pago por día');
await q(MARCA, [E, j({ kind: 'entrada', ...AQUI })]);
ok('entrar dos veces es una sola entrada', Number((await una(`select count(*) n from work_shifts where employee_id=$1`, [ANA])).n) === 1);
await atras(ANA, 200);
await q(MARCA, [E, j({ kind: 'salida', ...LEJOS })]);
await falla('no sale dos veces', MARCA, [E, j({ kind: 'salida' })], 'SIN_ENTRADA');
await as(U.dueno);
let a = await de('Ana');
ok('menos de su jornada: queda por revisar, sin decidir', a.parte === null && a.por_revisar.length === 1 && a.por_revisar[0].minutos === 200 && a.dias.length === 0, j(a.por_revisar));
ok('se ve la hora, el lugar y la distancia', a.jornadas[0].minutos === 200 && a.jornadas[0].lugar_salida === 'fuera' && Math.abs(a.jornadas[0].distancia_salida - 1112) < 5, j(a.jornadas));
await as(U.vendedor);
await q(MARCA, [E, j({ kind: 'entrada', ...AQUI })]);
// Otra jornada el mismo día (salió a almorzar): suman.
await una(`update work_shifts set started_at = started_at - interval '5 hours' where employee_id=$1 and ended_at is not null returning 1`, [ANA]);
await atras(ANA, 266);
await q(MARCA, [E, j({ kind: 'salida', ...AQUI })]);
await as(U.dueno);
a = await de('Ana');
ok('al completar 8 horas (15 min de tolerancia) el día se marca solo', Number(a.parte) === 1 && a.marco === null && a.por_revisar.length === 0 && Number(a.dias[0].monto) === 125, j(a));

console.log('\n== Pago por hora');
await as(U.cajero);
await q(MARCA, [E, j({ kind: 'entrada', ...AQUI })]);
await atras(LUIS, 95);
await q(MARCA, [E, j({ kind: 'salida', ...AQUI })]);
await as(U.dueno);
let l = await de('Luis');
ok('95 minutos a Q15.50 la hora = Q24.54', Number(l.dias[0].monto) === 24.54 && Number(l.dias[0].minutos) === 95 && l.periodo === null, j(l.dias));
await falla('no se le marca día completo', DIA, [E, LUIS, hoy, 1], 'EMPLEADO_INVALIDO');
const PL = { employee_id: LUIS, kind: 'pago', money_account_id: banco, days: [hoy], base: '24.54' };
const [{ id: P1 }] = await q(PAGAR, [E, k(), j(PL)]);
ok('se le paga', (await saldo(banco)) === 975.46 && (await de('Luis')).dias.length === 0);
await as(U.cajero);
await una(`update work_shifts set started_at = started_at - interval '3 hours', ended_at = ended_at - interval '3 hours' where employee_id=$1 returning 1`, [LUIS]);
await q(MARCA, [E, j({ kind: 'entrada', ...AQUI })]);
await atras(LUIS, 60);
await q(MARCA, [E, j({ kind: 'salida', ...AQUI })]);
await as(U.dueno);
ok('volver a entrar el mismo día suma otro pago', Number((await de('Luis')).dias[0].monto) === 15.5 && (await de('Luis')).dia_pagado === false);
await q(PAGAR, [E, k(), j({ ...PL, base: '15.50' })]);
ok('dos pagos por hora el mismo día', (await saldo(banco)) === 959.96, await saldo(banco));
await q(ANULAR, [E, P1, 'Prueba de anular']);
ok('anular devuelve solo esas horas', Number((await de('Luis')).dias[0].monto) === 24.54);

console.log('\n== El empleado ve lo suyo y confirma');
await as(U.cajero);
let x = await mia();
ok('ve su día y su pago, no los de otros', x.empleado.nombre === 'Luis' && x.dias.length === 1 && x.dias[0].minutos === 155 && x.pagos.length === 1 && !/Ana/.test(j(x)), j(x));
await q(RECIBI, [E, x.pagos[0].id]);
ok('confirma que recibió', (await mia()).pagos[0].recibido === true);
await falla('no confirma un pago ajeno', RECIBI, [E, P1], 'SUELDO_INVALIDO');
await falla('no abre Sueldos', `select public.payroll_board($1,current_date)`, [E], 'SIN_PERMISO');
await falla('ni corrige horas', FIJA, [E, j({ employee_id: LUIS, start: '00:00', end: '00:01', reason: 'Porque sí' })], 'SIN_PERMISO');
for (const tabla of ['work_places', 'work_shifts', 'work_checks']) await falla(`${tabla} cerrada`, `select * from ${tabla}`, [], 'permission denied');
await as(U.dueno);
ok('quien paga ve que fue recibido', (await pagos(LUIS)).some((p) => p.recibido) && (await pagos(LUIS)).some((p) => p.minutos === 60));

console.log('\n== Corregir');
await as(U.gerente);
const t = await tablero();
ok('el Gerente ve horas sin montos', t.empleados.length === 3 && t.empleados.every((e) => e.monto === undefined && e.dias === undefined && e.usuario_id === undefined) && t.usuarios.length === 0);
const fix = { employee_id: ANA, date: hace3, start: '08:00', end: '16:50', reason: 'Olvidó marcar' };
await falla('sin motivo no', FIJA, [E, j({ ...fix, reason: '' })], 'MOTIVO_REQUERIDO');
await falla('la suya no', FIJA, [E, j({ ...fix, employee_id: JEFE })], 'JORNADA_PROPIA');
await falla('ni se marca su propio día', DIA, [E, JEFE, ayer, 1], 'JORNADA_PROPIA');
const [{ id: S }] = await q(FIJA, [E, j(fix)]);
await falla('no se cruza con otra', FIJA, [E, j({ ...fix, start: '10:00', end: '11:00' })], 'JORNADA_INVALIDA');
await falla('hora mal escrita', FIJA, [E, j({ ...fix, start: '25:00' })], 'JORNADA_INVALIDA');
await falla('fecha futura', FIJA, [E, j({ ...fix, date: '2999-01-01' })], 'FECHA_INVALIDA');
await as(U.dueno);
let v = (await tablero(E, hace3)).empleados.find((e) => e.id === ANA);
ok('queda quién, por qué, y el día se marca', v.jornadas[0].motivo === 'Olvidó marcar' && v.jornadas[0].corrigio !== null && v.jornadas[0].lugar_entrada === 'a_mano' && Number(v.parte) === 1 && v.jornadas[0].minutos === 530, j(v.jornadas));
await as(U.gerente);
await q(FIJA, [E, j({ shift_id: S, start: '08:00', end: '12:00', reason: 'Se fue temprano' })]);
await as(U.dueno);
v = (await tablero(E, hace3)).empleados.find((e) => e.id === ANA);
ok('bajar las horas quita la marca y guarda la hora original', v.parte === null && v.por_revisar.length === 1 && Boolean(v.jornadas[0].original.salida), j(v.jornadas));
await q(DIA, [E, ANA, hace3, 0.5]);
ok('quien revisa decide medio día y se ve quién fue', (await tablero(E, hace3)).empleados.find((e) => e.id === ANA).marco !== null && (await de('Ana')).por_revisar.length === 0);
await q(FIJA, [E, j({ shift_id: S, removed: true, reason: 'No era de ella' })]);
ok('quitarla deja rastro', (await tablero(E, hace3)).empleados.find((e) => e.id === ANA).jornadas[0].quitada === true);
const noche = (await q(FIJA, [E, j({ ...fix, employee_id: LUIS, start: '20:00', end: '04:00', reason: 'Turno de noche' })]))[0].id;
ok('el turno de noche cruza la medianoche', Number((await una(`select minutes n from work_shifts where id=$1`, [noche])).n) === 480 && Number((await de('Luis')).dias.find((d) => d.fecha === hace3).monto) === 124);
await q(PAGAR, [E, k(), j({ ...PL, days: [hace3], base: '124.00' })]);
await falla('una jornada pagada no se corrige', FIJA, [E, j({ shift_id: noche, start: '20:00', end: '21:00', reason: 'Tarde ya' })], 'DIA_YA_PAGADO');

console.log('\n== Olvidó marcar la salida');
await as(U.gerente);
await q(MARCA, [E, j({ kind: 'entrada', ...AQUI })]);
await atras(JEFE, 20 * 60);
await as(U.dueno);
await falla('con jornada abierta no se quita al empleado', EMP, [E, j({ id: JEFE, archived: true })], 'EMPLEADO_EN_JORNADA');
ok('queda por revisar', (await de('Gerente')).por_revisar[0]?.sin_salida === true);
await as(U.gerente);
ok('a él ya no le sale abierta', (await mia()).entrada === null && (await mia()).dias.some((d) => d.sin_salida));
await falla('no cierra una entrada de ayer', MARCA, [E, j({ kind: 'salida' })], 'SIN_ENTRADA');
await q(MARCA, [E, j({ kind: 'entrada', ...AQUI })]);
ok('y puede entrar hoy', (await mia()).entrada !== null);

console.log('\n== Otra empresa y sin vincular');
await as(U.contador);
ok('sin vincular no ve nada', (await mia()).empleado === null);
await falla('ni marca', MARCA, [E, j({ kind: 'entrada' })], 'SIN_EMPLEADO');
await as(U.otro);
await falla('otra empresa no marca', MARCA, [E, j({ kind: 'entrada' })], 'SIN_PERMISO');
await falla('ni corrige', FIJA, [E, j(fix)], 'SIN_PERMISO');
await falla('ni desde la suya', FIJA, [E2, j({ shift_id: noche, removed: true, reason: 'Porque sí' })], 'JORNADA_INVALIDA');
await falla('ni fija la ubicación', LUGAR, [E, j({ ...AQUI, radius: 150 })], 'SOLO_DUENO');
await as(null, 'anon');
await falla('sin sesión no', MARCA, [E, j({ kind: 'entrada' })], 'permission denied');
await as(null);
await db.exec(leer('70_entrada_salida.sql'));
await db.exec(leer('71_ubicacion_precisa.sql'));
await as(U.dueno);
ok('se puede volver a correr', (await tablero()).empleados.length === 3);

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
