// =====================================================================
// cada_quien_su_negocio.mjs — el acceso sale solo del equipo de la empresa
// PROPÓSITO: Probar 66_cada_quien_su_negocio.sql: el dueño general no lee,
//            cambia ni se agrega a una empresa ajena, y en las suyas sigue
//            pudiendo todo.
// POR QUÉ EXISTE: Antes veía y cambiaba las empresas de los demás.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/cada_quien_su_negocio.mjs <repo>/supabase/erp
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
const U = { general: id('a0'), cliente: id('b1'), cajero: id('c1'), gerente: id('c2'), nuevo: id('d1') };
for (const [n, u] of Object.entries(U)) await q(`insert into auth.users (id,email) values ($1,$2)`, [u, `${n}@evi.test`]);
await q(`select app.set_owner('general@evi.test')`);
await as(U.general);
const [{ id: M }] = await q(`select public.create_company('MIA','Mía','1','abarroteria') id`);
await as(U.cliente);
const [{ id: A }] = await q(`select public.register_my_company('Del cliente','otro') id`);
await q(`select public.add_company_member($1,'cajero@evi.test','cajero')`, [A]);
await as(U.general);
await q(`select public.add_company_member($1,'gerente@evi.test','gerente')`, [M]);
await as(null);

const tablas = (await q(`select c.relname t, c.relkind k from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname='public' and c.relkind in ('r','v') and exists (select 1 from pg_attribute where attrelid=c.oid and attname='company_id' and not attisdropped) order by 1`));
const conFilas = [];
for (const { t } of tablas) if ((await q(`select exists(select 1 from public.${t} where company_id=$1) x`, [A]))[0].x) conFilas.push(t);

console.log(`\n== El dueño general ante una empresa ajena (${tablas.length} tablas, ${conFilas.length} con datos)`);
await as(U.general);
const ve = [];
for (const { t } of tablas) if ((await q(`select count(*)::int n from public.${t} where company_id=$1`, [A]).catch(() => [{ n: 0 }]))[0].n) ve.push(t);
ok('no lee ninguna tabla', ve.length === 0 && conFilas.length > 5, ve.join(', '));
const lista = await q(`select id from companies`);
ok('en la lista solo está la suya', lista.length === 1 && lista[0].id === M);
ok('no cambia sus datos', (await db.query(`update companies set name='x' where id=$1`, [A])).affectedRows === 0);
await falla('no se agrega a sí mismo', `select public.set_member($1,$2,'dueno',true)`, [A, U.general], 'SOLO_DUENO');
await falla('ni por correo', `select public.add_company_member($1,'general@evi.test','gerente')`, [A], 'SIN_PERMISO');
await falla('no ve el equipo', `select public.list_company_members($1)`, [A], 'SIN_PERMISO');
await falla('no cambia los límites', `select public.set_role_limit($1,'gerente','descuento_pct',50,'x')`, [A], 'SOLO_DUENO');
await falla('no abre su reporte', `select public.business_report($1,current_date,current_date)`, [A], 'SIN_PERMISO');
ok('no lee el nombre de los demás', (await q(`select id from user_profiles where id in ($1,$2)`, [U.cliente, U.cajero])).length === 0);
const [{ g }] = await q(`select public.owner_managers() g`);
ok('Gerentes trae solo las suyas', g.length === 1 && g[0].id === M && g[0].gerentes.length === 1);

console.log('\n== En la suya, igual que antes');
ok('cambia los datos', (await db.query(`update companies set name='Mía 2' where id=$1`, [M])).affectedRows === 1);
ok('lee el nombre de su equipo', (await q(`select id from user_profiles where id=$1`, [U.gerente])).length === 1);
const faltan = await q(`select code from public.permissions where not (select app.has_permission($1, code))`, [M]);
ok('tiene todos los permisos', faltan.length === 0, JSON.stringify(faltan));
await q(`select public.set_role_limit($1,'gerente','descuento_pct',9,'prueba')`, [M]);
await q(`select public.add_company_member($1,'nuevo@evi.test','dueno')`, [M]);
ok('nombra a otro Dueño', true);
const [{ id: M2 }] = await q(`select public.create_company('DOS','Dos','2','otro') id`);
ok('crea otra empresa y entra', (await q(`select id from companies`)).length === 2 && !!M2);

console.log('\n== El cliente y su equipo');
await as(U.cliente);
ok('el cliente ve solo la suya', (await q(`select id from companies`)).every((c) => c.id === A));
ok('y manda en ella', (await q(`select bool_and(app.has_permission($1, code)) p from public.permissions`, [A]))[0].p === true
  && (await db.query(`update companies set name='Del cliente 2' where id=$1`, [A])).affectedRows === 1);
await as(U.cajero);
ok('el cajero entra solo a la del cliente', (await q(`select id from companies`)).length === 1);
ok('el cajero no gana permisos', (await q(`select app.has_permission($1,'reportes.ver') p`, [A]))[0].p === false);
await falla('el cajero no cambia límites', `select public.set_role_limit($1,'gerente','descuento_pct',50,'x')`, [A], 'SOLO_DUENO');

console.log('\n== Lo que queda del acceso general y volver a correr');
await as(null);
const usan = (await q(`select p.proname n from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname in ('app','public')
  and (p.prosrc ~ 'app\\.(is_owner|require_owner)\\(' or p.prosrc ~ '\\mis_owner\\M') order by 1`)).map((r) => r.n);
console.log('    todavía lo miran:', [...new Set(usan)].join(', '));
ok('ninguna función de acceso lo usa', !usan.some((n) => ['is_member', 'has_permission', 'is_company_owner', 'sees_cash', 'limit_value'].includes(n)));
const pol = await q(`select tablename from pg_policies where coalesce(qual,'')||coalesce(with_check,'') ~ 'is_owner\\(\\)'`);
ok('solo la bitácora general lo usa en políticas', pol.every((p) => p.tablename === 'audit_log'), JSON.stringify(pol));
await db.exec(leer('66_cada_quien_su_negocio.sql'));
ok('se puede correr otra vez', true);
await db.exec(leer('revisiones', 'a_que_empresas_entro.sql'));
await q(`update company_members set active=false where user_id=$1`, [U.general]);
await falla('se detiene si el dueño quedaría fuera de todo', leer('66_cada_quien_su_negocio.sql').split('-- 1. Quién')[0], [], 'No se cambió nada');

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
