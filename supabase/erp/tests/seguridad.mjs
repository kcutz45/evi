// =====================================================================
// seguridad.mjs — auditoría de acceso de la base ERP
// PROPÓSITO: Con los permisos amplios que Supabase da por defecto, probar
//            que nadie sin sesión, sin empresa o de OTRA empresa puede
//            leer, escribir ni usar las funciones de una empresa ajena.
// POR QUÉ EXISTE: Pedido del dueño (26-dic-2026) antes de publicar. Las
//            demás pruebas no imitan esos permisos por defecto.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/seguridad.mjs <repo>/supabase/erp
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
const ok = (n, lista) => { if (lista.length === 0) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, `(${lista.length})\n     ` + lista.join('\n     ')); } };
const q = async (s, p) => (await db.query(s, p)).rows;
const as = async (uid, rol = 'authenticated') => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); ${uid || rol === 'anon' ? `set role ${rol};` : ''}`);
const id = (n) => `00000000-0000-0000-0000-0000000000${n}`;
const U = { owner: id('a0'), ajeno: id('d1'), suelto: id('e1') };
for (const [n, u] of Object.entries(U)) await q(`insert into auth.users (id,email) values ($1,$2)`, [u, `${n}@evi.test`]);
await q(`select app.set_owner('owner@evi.test')`);
await as(U.owner);
const [{ id: V }] = await q(`select public.create_company('VIC','Víctima','1','abarroteria') id`);
await as(null);
for (const f of ['abarroteria.sql', 'farmacia.sql']) await db.exec(leer('muestras', f)).catch((e) => console.log('muestra', f, e.message));
await as(U.ajeno);
const [{ id: A }] = await q(`select public.register_my_company('Ajena','otro') id`);
await as(null);

const EN = `join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public'`;
const nombres = (r) => r.map((x) => Object.values(x).join(' '));
console.log('\n== Reglas generales');
ok('toda tabla tiene protección por fila', nombres(await q(`select relname from pg_class c ${EN} and relkind in ('r','p') and not relrowsecurity`)));
ok('sin sesión no hay permiso sobre ninguna tabla', nombres(await q(`select relname from pg_class c ${EN} and relkind in ('r','v','p')
  and has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')`)));
ok('nadie de la app puede vaciar una tabla', nombres(await q(`select relname from pg_class c ${EN} and relkind = 'r' and has_table_privilege('authenticated', c.oid, 'TRUNCATE')`)));
ok('el libro de movimientos de dinero solo se lee', nombres(await q(`select p from unnest(array['INSERT','UPDATE','DELETE']) p where has_table_privilege('authenticated','public.money_movements',p)`)));
ok('sin sesión solo se consulta el estado de la cuenta', nombres(await q(`select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = pronamespace
  where nspname = 'public' and prorettype <> 'trigger'::regtype and has_function_privilege('anon', p.oid, 'execute') and proname <> 'login_account_status'`)));
ok('toda función con privilegios fija su search_path', nombres(await q(`select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = pronamespace
  where nspname in ('public','app') and prosecdef and coalesce(array_to_string(proconfig, ','), '') not like '%search_path%'`)));
ok('toda vista respeta los permisos de quien consulta', nombres(await q(`select relname from pg_class c ${EN} and relkind = 'v'
  and coalesce(array_to_string(reloptions, ','), '') !~ 'security_invoker=(true|on|1)'`)));

const conEmpresa = (await q(`select c.relname t, c.relkind k from pg_class c ${EN} and relkind in ('r','v')
  and exists (select 1 from pg_attribute where attrelid = c.oid and attname = 'company_id' and not attisdropped) order by 1`));
let conDatos = 0;
for (const { t } of conEmpresa) conDatos += (await q(`select exists(select 1 from public.${t} where company_id <> $1) x`, [A]))[0].x ? 1 : 0;
console.log(`\n== Leer y escribir en empresas ajenas (${conEmpresa.length} tablas y vistas, ${conDatos} con datos)`);
for (const [quien, uid] of [['de otra empresa', U.ajeno], ['con cuenta y sin empresa', U.suelto], ['sin sesión', null]]) {
  await as(uid, uid ? 'authenticated' : 'anon');
  const ven = [], escriben = [];
  for (const { t, k } of conEmpresa) {
    await q(`select count(*)::int c from public.${t} where company_id <> $1`, [A]).then((r) => { if (r[0].c > 0) ven.push(`${t}: ${r[0].c}`); }, () => {});
    if (k !== 'r') continue;
    await q(`insert into public.${t} (company_id) values ($1)`, [V]).then(() => escriben.push(`${t} insertó`), (e) => { if (e.code !== '42501') escriben.push(`${t}: ${e.message}`); });
    for (const s of [`update public.${t} set company_id = company_id where company_id <> $1 returning 1`, `delete from public.${t} where company_id <> $1 returning 1`]) {
      await q(s, [A]).then((r) => { if (r.length) escriben.push(`${t}: ${s.slice(0, 6)}`); }, () => {});
    }
  }
  ok(`${quien}: no lee nada ajeno`, ven);
  ok(`${quien}: no escribe nada ajeno`, escriben);
}
await as(U.ajeno);
ok('otra empresa: no ve empresas ni perfiles ajenos', [
  ...nombres(await q(`select name from public.companies where id <> $1`, [A])),
  ...nombres(await q(`select full_name, id from public.user_profiles where id <> $1`, [U.ajeno]))]);
await q(`update public.user_profiles set is_owner = true where id = $1`, [U.ajeno]).then(() => ok('nadie se nombra dueño general', ['pudo']), () => ok('nadie se nombra dueño general', []));

await as(null);
const VACIO = { uuid: 'gen_random_uuid()', text: `'x'`, jsonb: `'{}'::jsonb`, numeric: '1', boolean: 'true', integer: '1', smallint: '1::smallint', bigint: '1',
  date: 'current_date', 'timestamp with time zone': 'now()', 'uuid[]': `array[gen_random_uuid()]`, 'text[]': `array['x']` };
const funcs = await q(`select p.oid::regprocedure::text firma, p.proname, p.proargnames[1:p.pronargs] args,
    (select array_agg(format_type(t, null) order by o) from unnest(p.proargtypes::oid[]) with ordinality x(t, o)) tipos
  from pg_proc p join pg_namespace n on n.oid = pronamespace
 where nspname = 'public' and prorettype <> 'trigger'::regtype and has_function_privilege('authenticated', p.oid, 'execute') order by 1`);
const deEmpresa = funcs.filter((f) => f.args?.includes('p_company'));
console.log(`\n== Usar las ${deEmpresa.length} funciones de empresa contra una empresa ajena`);
// Este revisa primero que el pago tenga monto: se le manda uno válido para llegar al permiso.
const DATOS = { register_payment: `'{"direction":"entrante","amount":1,"method":"efectivo"}'::jsonb` };
const PERMISO = /SIN_PERMISO|VENTA_NO_VISIBLE|SIN_SESION|SOLO_DUENO|SIN_ACCESO|NO_ES_MIEMBRO|permission denied/;
for (const [quien, uid] of [['de otra empresa', U.ajeno], ['con cuenta y sin empresa', U.suelto]]) {
  const pasan = [];
  for (const f of deEmpresa) {
    const vals = f.args.map((a, i) => (a === 'p_company' ? `'${V}'::uuid` : a === 'p_role' ? `'cajero'` : a === 'p_payload' && DATOS[f.proname] ? DATOS[f.proname] : `${VACIO[f.tipos[i]] ?? 'null'}`));
    await as(null); await db.exec('begin'); await db.exec(`select set_config('request.jwt.claim.sub', '${uid}', true); set local role authenticated;`);
    await q(`select public.${f.proname}(${f.args.map((a, i) => `${a} => ${vals[i]}`).join(', ')}) r`)
      .then((r) => pasan.push(`${f.proname} → ${JSON.stringify(r).slice(0, 120)}`), (e) => { if (!PERMISO.test(e.message)) pasan.push(`${f.proname}: ${e.message.slice(0, 120)}`); });
    await db.exec('rollback');
  }
  ok(`${quien}: todas piden permiso antes que nada`, pasan);
}
console.log('\n  Funciones sin empresa en sus datos:', funcs.filter((f) => !f.args?.includes('p_company')).map((f) => f.proname).join(', '));
console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
