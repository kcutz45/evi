// =====================================================================
// gerentes_muestras.mjs — pruebas de 47_gerentes.sql y muestras/*.sql
// PROPÓSITO: Probar que el Gerente maneja solo a su equipo (y no puede
//            subirse permisos ni tocar otra empresa), que el dueño ve a
//            todos los gerentes, el aviso de qué dato falló al entrar, y
//            que las dos empresas de muestra quedan cuadradas.
// POR QUÉ EXISTE: es seguridad y son SQL que se corren a mano en la base real.
// DEPENDE DE: @electric-sql/pglite en la carpeta desde la que se corre.
// USADO EN:   node <repo>/supabase/erp/tests/gerentes_muestras.mjs <repo>/supabase/erp
// =====================================================================
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const { PGlite } = await import(pathToFileURL(
  path.join(process.cwd(), 'node_modules', '@electric-sql', 'pglite', 'dist', 'index.js')).href);
const dir = process.argv[2];
const db = new PGlite();
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}',
    raw_app_meta_data jsonb default '{}', deleted_at timestamptz, banned_until timestamptz,
    email_confirmed_at timestamptz default now(), last_sign_in_at timestamptz, created_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
  grant usage on schema public to authenticated, anon;
`);
const leer = (...p) => fs.readFileSync(path.join(dir, ...p), 'utf8');
for (const f of fs.readdirSync(dir).filter((x) => /^\d\d_.*\.sql$/.test(x)).sort()) {
  try { await db.exec(leer(f)); } catch (e) { console.log('ERROR en', f, e.message); process.exit(1); }
}
await db.exec(leer('47_gerentes.sql')); // re-ejecutable
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, x); } };
const q = async (s, p) => (await db.query(s, p)).rows;
const one = async (s, p) => (await q(s, p))[0];
const as = async (uid, rol = 'authenticated') => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); ${uid || rol === 'anon' ? `set role ${rol};` : ''}`);
const raiz = () => as(null);
const err = async (n, s, code, p) => { try { await db.query(s, p); ok(n, false, '(no falló)'); } catch (e) { ok(n, e.message.includes(code), '→ ' + e.message); } };
const id = (n) => `00000000-0000-0000-0000-0000000000${n}`;
const U = { owner: id('a0'), ger: id('b1'), ger2: id('b2'), caj: id('c1'), bod: id('c2'), nuevo: id('c3'), ajeno: id('d1') };
await raiz();
await q(`insert into auth.users (id,email) values ($1,'owner@evi.test')`, [U.owner]);
await q(`select app.set_owner('owner@evi.test')`);
await as(U.owner);
const E = (await one(`select public.create_company('E1','Uno','1','abarroteria') id`)).id;
const F = (await one(`select public.create_company('F1','Dos','2','farmacia') id`)).id;
await raiz();
const staff = async (u, emp, tel) => q(`insert into auth.users (id,email,raw_app_meta_data) values ($1,$2,$3)`,
  [u, `${tel}@personal.evi.invalid`, { evi_personal: true, telefono: tel, evi_company: emp }]);
for (const [u, emp, tel] of [[U.ger, E, '50255550001'], [U.ger2, E, '50255550002'], [U.caj, E, '50255550003'], [U.bod, E, '50255550004'], [U.nuevo, E, '50255550005'], [U.ajeno, F, '50255550006']]) await staff(u, emp, tel);
await as(U.owner);
for (const [u, r, emp] of [[U.ger, 'gerente', E], [U.ger2, 'gerente', E], [U.caj, 'cajero', E], [U.ajeno, 'gerente', F]]) await q(`select public.add_staff_member($1,$2,$3)`, [emp, u, r]);

console.log('\n== El Gerente maneja a su equipo');
await as(U.ger);
const eq = (await one(`select public.list_company_members($1) e`, [E])).e;
const m = (u) => eq.miembros.find((x) => x.user_id === u);
ok('ve a su equipo', eq.miembros.length === 4, eq.miembros.length);
ok('cajero editable; otro gerente, dueño y él mismo no', m(U.caj).editable && !m(U.ger2).editable && !m(U.owner).editable && !m(U.ger).editable);
ok('no se le ofrecen Dueño ni Gerente', !eq.roles.some((r) => ['dueno', 'gerente'].includes(r.codigo)));
ok('sí se le ofrecen los demás roles', eq.roles.length === 5, eq.roles.map((r) => r.codigo).join());
ok('no puede repartir «equipo.manejar»', !eq.permisos.some((p) => p.codigo === 'equipo.manejar') && eq.permisos.length > 20);
await q(`select public.staff_check_create($1,'bodeguero')`, [E]);
await q(`select public.add_staff_member($1,$2,'bodeguero')`, [E, U.bod]);
await q(`select public.staff_check_manage($1,$2)`, [E, U.bod]);
await q(`select public.set_member_permission($1,$2,'venta.anular',true)`, [E, U.caj]);
await q(`select public.set_company_member_active($1,$2,'cajero',false)`, [E, U.caj]);
await q(`select public.set_company_member_active($1,$2,'cajero',true)`, [E, U.caj]);
ok('crea personal, da permiso, quita y devuelve acceso', true);

console.log('\n== Lo que el Gerente NO puede');
await err('crear otro gerente', `select public.staff_check_create($1,'gerente')`, 'SOLO_DUENO_EQUIPO', [E]);
await err('crear un dueño', `select public.staff_check_create($1,'dueno')`, 'ROL_INVALIDO', [E]);
await err('hacer gerente al cajero', `select public.add_staff_member($1,$2,'gerente')`, 'SOLO_DUENO_EQUIPO', [E, U.caj]);
await err('sacar al otro gerente', `select public.set_company_member_active($1,$2,'gerente',false)`, 'SOLO_DUENO_EQUIPO', [E, U.ger2]);
await err('cambiar el PIN del otro gerente', `select public.staff_check_manage($1,$2)`, 'SOLO_DUENO_EQUIPO', [E, U.ger2]);
await err('sacar al dueño', `select public.set_company_member_active($1,$2,'dueno',false)`, 'SOLO_DUENO', [E, U.owner]);
await err('darse permisos a sí mismo', `select public.set_member_permission($1,$2,'venta.anular',true)`, 'SOLO_DUENO_EQUIPO', [E, U.ger]);
await err('repartir el manejo del equipo', `select public.set_member_permission($1,$2,'equipo.manejar',true)`, 'SOLO_DUENO_EQUIPO', [E, U.caj]);
await err('ver el equipo de otra empresa', `select public.list_company_members($1)`, 'SIN_PERMISO', [F]);
await err('crear gente en otra empresa', `select public.staff_check_create($1,'cajero')`, 'SIN_PERMISO', [F]);
await err('ver a todos los gerentes', `select public.owner_managers()`, 'SOLO_DUENO');
await err('usar la función vieja set_member', `select public.set_member($1,$2,'gerente',true)`, 'SOLO_DUENO', [E, U.caj]);
await err('crear empresas', `select public.create_company('X','X','1','otro')`, 'SOLO_DUENO');
ok('por RLS solo ve su empresa', (await q(`select id from companies`)).length === 1);
await as(U.caj);
await err('el cajero no ve el equipo', `select public.list_company_members($1)`, 'SIN_PERMISO', [E]);

console.log('\n== Cajero con «equipo.manejar» dado por el dueño');
await as(U.owner);
await q(`select public.set_member_permission($1,$2,'equipo.manejar',true)`, [E, U.caj]);
await as(U.caj);
await err('no crea un contador (puede más que él)', `select public.staff_check_create($1,'contador')`, 'SOLO_DUENO_EQUIPO', [E]);
await err('no cambia el PIN del bodeguero (puede cosas que él no)', `select public.staff_check_manage($1,$2)`, 'SOLO_DUENO_EQUIPO', [E, U.bod]);
await q(`select public.staff_check_create($1,'cajero')`, [E]);
ok('sí crea otro cajero', true);

console.log('\n== El dueño controla a los gerentes');
await as(U.owner);
let g = (await one(`select public.owner_managers() g`)).g;
ok('ve las dos empresas', g.length === 2);
ok('dos gerentes en Uno, con teléfono', g.find((x) => x.id === E).gerentes.length === 2 && g.find((x) => x.id === E).gerentes[0].telefono.startsWith('502'));
await q(`select public.set_company_member_active($1,$2,'gerente',false)`, [E, U.ger]);
await as(U.ger);
await err('gerente suspendido: ya no entra a nada', `select public.list_company_members($1)`, 'SIN_PERMISO', [E]);
ok('gerente suspendido: no ve la empresa', (await q(`select id from companies`)).length === 0);

console.log('\n== Qué dato falló al entrar');
await as(null, 'anon');
const st = async (c) => (await one(`select public.login_account_status($1) s`, [c])).s;
ok('correo que existe', await st(' OWNER@evi.test ') === 'existe');
ok('correo que no existe', await st('nadie@evi.test') === 'no_existe');
for (let i = 0; i < 10; i++) await st('x@x.x');
ok('después de 12 consultas: limite', await st('owner@evi.test') === 'limite');
await err('anon no lee la tabla de intentos', `select * from app.login_checks`, 'permission denied');

for (const [archivo, codigo, productos] of [['farmacia.sql', 'FARMA', 26], ['abarroteria.sql', 'ABARR', 28]]) {
  console.log(`\n== Muestra ${archivo}`);
  await raiz();
  const otras = JSON.stringify(await q(`select id, updated_at from companies order by id`));
  const t = Date.now();
  try { await db.exec(leer('muestras', archivo)); } catch (e) { ok('corre completo', false, e.message + ' ' + (e.where ?? '')); await db.exec('rollback'); continue; }
  ok(`corre completo (${((Date.now() - t) / 1000).toFixed(1)} s)`, true);
  const C = (await one(`select id from companies where code=$1`, [codigo])).id;
  const n = async (s) => Number((await one(s, [C])).n);
  ok(`${productos} productos`, await n(`select count(*) n from products where company_id=$1`) === productos);
  const ventas = await n(`select count(*) n from sales where company_id=$1 and status='confirmada'`);
  ok(`más de 120 ventas (${ventas})`, ventas > 120);
  ok('ventas en 20 días o más', await n(`select count(distinct business_date) n from sales where company_id=$1`) >= 20);
  ok('nada con fecha futura', await n(`select count(*) n from sales where company_id=$1 and (confirmed_at > now() or business_date > app.gt_today())`) === 0);
  ok('la fecha y la hora coinciden', await n(`select count(*) n from sales where company_id=$1 and (confirmed_at at time zone 'America/Guatemala')::date <> business_date`) === 0);
  ok('libro cuadrado', await n(`select coalesce(sum(debit-credit),0) n from ledger_lines where company_id=$1`) === 0);
  ok('ningún asiento descuadrado', await n(`select count(*) n from (select entry_id from ledger_lines where company_id=$1 group by 1 having sum(debit)<>sum(credit)) x`) === 0);
  ok('nada negativo en tienda', await n(`select count(*) n from stock_levels s join locations l on l.id=s.location_id where s.company_id=$1 and l.kind='interna' and s.quantity<0`) === 0);
  ok('inventario = libro (±Q2)', Math.abs(await n(`select (select sum(qty_remaining*unit_cost) from cost_layers where company_id=$1) - (select sum(debit-credit) from ledger_lines ll join ledger_accounts a on a.id=ll.account_id where ll.company_id=$1 and a.system_key='inventario') n`)) <= 2, await n(`select (select sum(qty_remaining*unit_cost) from cost_layers where company_id=$1) - (select sum(debit-credit) from ledger_lines ll join ledger_accounts a on a.id=ll.account_id where ll.company_id=$1 and a.system_key='inventario') n`));
  ok('ventas con ganancia', await n(`select sum(total-vat-cost_total) n from sales where company_id=$1`) > 0);
  ok('productos bajo el mínimo', await n(`select count(*) n from product_variants v where company_id=$1 and min_stock > (select coalesce(sum(quantity),0) from stock_levels s join locations l on l.id=s.location_id where s.variant_id=v.id and l.kind='interna')`) >= 4);
  ok('caja libre para probar', await n(`select count(*) n from cash_sessions where company_id=$1 and status='abierta'`) === 0);
  ok('las otras empresas no cambiaron', JSON.stringify(await q(`select id, updated_at from companies where code<>$1 order by id`, [codigo])) === otras);
  await as(U.owner);
  const p = (await one(`select public.today_panel($1) p`, [C])).p;
  ok('el Panel responde: dinero, deuda y fiado', Number(p.dinero.total) > 0 && Number(p.tareas.deuda_total) > 0 && Number(p.tareas.fiado_total) > 0, JSON.stringify([p.dinero?.total, p.tareas]));
  console.log('    dinero', p.dinero.total, '· deuda', p.tareas.deuda_total, '· fiado', p.tareas.fiado_total);
  await raiz();
  const hoy = (await one(`select sum(total) t from sales where company_id=$1 and business_date=app.gt_today()`, [C])).t;
  console.log('    ventas de 21 días', (await one(`select sum(total) t from sales where company_id=$1`, [C])).t, '· hoy', hoy);
  await raiz();
  try { await db.exec(leer('muestras', archivo)); ok('dos veces: avisa', false); } catch (e) { ok('dos veces: avisa y no duplica', e.message.includes('ya existe'), e.message); await db.exec('rollback'); }
}
console.log(`\n${pass} pasaron, ${fail} fallaron`);
process.exit(fail ? 1 : 0);
