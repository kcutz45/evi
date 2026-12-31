// =====================================================================
// permisos_persona.mjs — según su puesto, permitido o quitado
// PROPÓSITO: Probar 75_permisos_por_persona.sql: lo quitado se cierra en la
//            base, el Dueño no pierde nada y cada quien maneja solo lo suyo.
// POR QUÉ EXISTE: Pedido del dueño (31-dic-2026).
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/permisos_persona.mjs <repo>/supabase/erp
//             REAL=1: sin 58 ni 64.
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
const fuera = process.env.REAL ? ['58', '64'] : [];
const NUEVO = '75_permisos_por_persona.sql';
for (const f of fs.readdirSync(dir).filter((x) => /^\d\d_.*\.sql$/.test(x) && !x.startsWith('00') && !fuera.includes(x.slice(0, 2)) && x < NUEVO).sort()) await correr(f);

let pass = 0, fail = 0;
const ok = (n, c, d = '') => { if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, d); } };
const q = async (s, p) => (await db.query(s, p)).rows;
const one = async (s, p) => (await q(s, p))[0];
const falla = async (n, s, p, codigo) => q(s, p).then(() => ok(n, false, 'no falló'), (e) => ok(n, e.message.includes(codigo), e.message));
const as = async (uid) => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); ${uid ? 'set role authenticated;' : ''}`);
const j = JSON.stringify;
const id = (n) => `00000000-0000-0000-0000-0000000000${n}`;
const U = { owner: id('a0'), ger: id('b1'), caj: id('b2'), bod: id('b3'), ven: id('b4'), con: id('b5'), reg: id('b6'), extra: id('b7'), dueno2: id('b8'), ajeno: id('d1') };
for (const [n, u] of Object.entries(U)) await q(`insert into auth.users (id,email) values ($1,$2)`, [u, `${n}@evi.test`]);
await q(`select app.set_owner('owner@evi.test')`);
await as(U.owner);
const E = (await one(`select public.create_company('FAR','Farmacia','1','farmacia') id`)).id;
const E2 = (await one(`select public.create_company('OTR','Otra','2','otro') id`)).id;
for (const [u, r] of [[U.ger, 'gerente'], [U.caj, 'cajero'], [U.bod, 'bodeguero'], [U.ven, 'vendedor'], [U.con, 'contador'], [U.reg, 'regente'], [U.extra, 'cajero'], [U.dueno2, 'dueno']]) await q(`select public.set_member($1,$2,$3,true)`, [E, u, r]);
await q(`select public.set_member($1,$2,'cajero',true)`, [E2, U.ajeno]);
await q(`select public.set_member($1,$2,'bodeguero',true)`, [E2, U.bod]);
await q(`select public.set_member_permission($1,$2,'compra.pedir',true)`, [E, U.extra]);
await q(`select public.set_member_permission($1,$2,'compra.facturar',true)`, [E, U.extra]);
await q(`select public.set_member_permission($1,$2,'compra.facturar',false)`, [E, U.extra]);

// Se llama como postgres con la sesión de la persona: app.* no se expone.
const puede = async (u, p, e = E) => { await as(null); await q(`select set_config('request.jwt.claim.sub', $1, false)`, [u]); return (await one(`select app.has_permission($1,$2) r`, [e, p])).r; };
const foto = async () => {
  const r = {};
  const codigos = (await as(null), await q(`select code from permissions order by 1`)).map((x) => x.code);
  for (const [n, u] of Object.entries(U)) for (const e of [E, E2]) for (const c of codigos) if (await puede(u, c, e)) (r[`${n}|${e === E ? 1 : 2}`] ??= []).push(c);
  return j(r);
};
const modo = (u, p, m, e = E) => [`select public.set_member_permission_mode($1,$2,$3,$4)`, [e, u, p, m]];
const poner = async (quien, ...x) => { await as(quien); await q(...modo(...x)); };

console.log('Al correrlo, nadie gana ni pierde');
const antes = await foto();
await as(null); await correr(NUEVO); await correr(NUEVO);
ok('los permisos de todos quedan igual', antes === await foto());

console.log('Quitar, permitir y volver al puesto');
ok('el cajero vende por su puesto', await puede(U.caj, 'venta.confirmar'));
await poner(U.owner, U.caj, 'cobro.registrar', 'quitado');
ok('se le quita recibir abonos', !(await puede(U.caj, 'cobro.registrar')));
ok('sigue vendiendo', await puede(U.caj, 'venta.confirmar'));
ok('a otro cajero no le cambia', await puede(U.extra, 'cobro.registrar'));
await poner(U.owner, U.caj, 'cobro.registrar', 'rol');
ok('vuelve a lo de su puesto', await puede(U.caj, 'cobro.registrar'));
await poner(U.owner, U.caj, 'compra.pedir', 'permitido');
ok('se le permite uno que no trae', await puede(U.caj, 'compra.pedir'));
await poner(U.owner, U.caj, 'compra.pedir', 'quitado');
ok('quitar lo permitido', !(await puede(U.caj, 'compra.pedir')));
await poner(U.owner, U.bod, 'compra.pedir', 'quitado');
ok('el bodeguero recibe pero no pide', !(await puede(U.bod, 'compra.pedir')) && await puede(U.bod, 'compra.recibir'));
ok('en su otra empresa sí pide', await puede(U.bod, 'compra.pedir', E2));

console.log('La base lo cierra de verdad');
await poner(U.owner, U.ven, 'clientes.editar', 'quitado');
await as(U.ven);
await falla('no crea clientes', `insert into customers (company_id,name) values ($1,'Prueba')`, [E], 'row-level security');
await poner(U.owner, U.ven, 'clientes.editar', 'rol');
await as(U.ven);
await q(`insert into customers (company_id,name) values ($1,'Prueba')`, [E]).then(() => ok('al devolverlo, sí', true), (e) => ok('al devolverlo, sí', false, e.message));
await poner(U.owner, U.con, 'reportes.ver', 'quitado'); await poner(U.owner, U.con, 'costos.ver', 'quitado');
await as(null); await q(`select set_config('request.jwt.claim.sub', $1, false)`, [U.con]);
ok('el contador sin reportes ni costos no los ve', !(await one(`select app.sees_costs($1) r`, [E])).r && !(await one(`select app.sees_cash($1) r`, [E])).r);

console.log('Quién puede cambiarlo');
await as(U.caj);
await falla('un cajero no cambia a otro', ...modo(U.extra, 'venta.confirmar', 'quitado'), 'SIN_PERMISO');
await falla('ni se devuelve lo suyo', ...modo(U.caj, 'compra.pedir', 'permitido'), 'SIN_PERMISO');
await as(U.ajeno);
await falla('alguien de otra empresa, tampoco', ...modo(U.caj, 'venta.confirmar', 'quitado'), 'SIN_PERMISO');
await as(U.ger);
await falla('el Gerente no cambia los suyos', ...modo(U.ger, 'venta.anular', 'rol'), 'SOLO_DUENO_EQUIPO');
await falla('ni los del Dueño', ...modo(U.dueno2, 'venta.anular', 'quitado'), 'SOLO_DUENO_EQUIPO');
await falla('ni da manejar el equipo', ...modo(U.caj, 'equipo.manejar', 'permitido'), 'SOLO_DUENO_EQUIPO');
await poner(U.ger, U.caj, 'cobro.registrar', 'quitado');
ok('sí le quita a su cajero', !(await puede(U.caj, 'cobro.registrar')));
await poner(U.owner, U.ger, 'compra.anular', 'quitado');
await as(U.ger);
await falla('no da el que a él le quitaron', ...modo(U.caj, 'compra.anular', 'permitido'), 'SOLO_DUENO_EQUIPO');
await poner(U.owner, U.ger, 'equipo.manejar', 'quitado');
await as(U.ger);
await falla('sin «Manejar el equipo» no cambia a nadie', ...modo(U.caj, 'cobro.registrar', 'rol'), 'SIN_PERMISO');
await falla('ni abre la lista', `select public.list_company_members($1)`, [E], 'SIN_PERMISO');
await as(U.owner);
await falla('al Dueño no se le quita nada', ...modo(U.dueno2, 'venta.anular', 'quitado'), 'DUENO_PUEDE_TODO');
await falla('ni el Dueño se limita solo', ...modo(U.owner, 'venta.anular', 'quitado'), 'DUENO_PUEDE_TODO');
await falla('modo inventado', ...modo(U.caj, 'venta.anular', 'todo'), 'DATO_INVALIDO');
await falla('modo vacío', ...modo(U.caj, 'venta.anular', null), 'DATO_INVALIDO');
await falla('permiso inventado', ...modo(U.caj, 'no.existe', 'quitado'), 'PERMISO_INVALIDO');
await falla('alguien que no es del equipo', ...modo(U.ajeno, 'venta.anular', 'quitado'), 'MIEMBRO_NO_EXISTE');
await as(U.caj);
await falla('no se escribe directo en la tabla', `update member_permission_grants set denied=false`, [], 'permission denied');

console.log('La lista y la versión anterior de la app');
await as(U.owner);
const lista = (await one(`select public.list_company_members($1) r`, [E])).r.miembros;
const m = (u) => lista.find((x) => x.user_id === u);
ok('dice lo quitado', m(U.bod).permisos_quitados.includes('compra.pedir') && m(U.extra).permisos_quitados.length === 0, j(m(U.bod)));
ok('y lo permitido', m(U.extra).permisos_extra.includes('compra.pedir') && !m(U.caj).permisos_extra.includes('compra.pedir'));
await q(`select public.set_member_permission($1,$2,'compra.pedir',true)`, [E, U.bod]);
ok('la función anterior da', await puede(U.bod, 'compra.pedir'));
await as(U.owner);
await q(`select public.set_member_permission($1,$2,'compra.pedir',false)`, [E, U.bod]);
ok('y vuelve al puesto', await puede(U.bod, 'compra.pedir'));
await as(U.owner);
await falla('sin dato, avisa', `select public.set_member_permission($1,$2,'compra.pedir',null)`, [E, U.bod], 'DATO_INVALIDO');
await q(`select public.set_company_member_active($1,$2,'cajero',false)`, [E, U.extra]);
ok('sin puesto vigente, lo permitido no vale', !(await puede(U.extra, 'compra.pedir')));
await as(null);
ok('queda en la bitácora con antes y después', (await one(`select count(*)::int c from audit_log where action='permiso.cambiar'`)).c > 8);
ok('sin sesión no se puede llamar', !(await one(`select has_function_privilege('anon','public.set_member_permission_mode(uuid,uuid,text,text)','execute') r`)).r);
console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
