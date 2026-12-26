// =====================================================================
// registro.mjs — pruebas de 48_registro.sql
// PROPÓSITO: Probar que un cliente crea su empresa solo, que manda en
//            la suya sin topes y que no alcanza ninguna otra.
// POR QUÉ EXISTE: es seguridad y son SQL que se corren a mano en la base real.
// DEPENDE DE: @electric-sql/pglite en la carpeta desde la que se corre.
// USADO EN:   node <repo>/supabase/erp/tests/registro.mjs <repo>/supabase/erp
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
await db.exec(leer('48_registro.sql')); // re-ejecutable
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
await raiz();
const alta = (u, mail, meta = {}, conf = new Date()) => q(`insert into auth.users (id,email,raw_app_meta_data,email_confirmed_at) values ($1,$2,$3,$4)`, [u, mail, meta, conf]);
await alta(U.ger, 'cliente@x.test'); await alta(U.ger2, 'otro@x.test');
await alta(U.caj, '50255550003@personal.evi.invalid', { evi_personal: true, telefono: '50255550003', evi_company: E });
await alta(U.bod, 'sinconfirmar@x.test', {}, null);
const REG = `select public.register_my_company($1,$2) id`;

console.log('\n== Registro');
await as(U.ger);
await err('nombre vacío', REG, 'DATO_INVALIDO', [' ', 'farmacia']);
await err('giro inventado', REG, 'DATO_INVALIDO', ['Mi tienda', 'banco']);
ok('antes no ve empresas', (await q(`select 1 from companies`)).length === 0);
const C = (await one(REG, ['  Farmacia Luz ', 'farmacia'])).id;
const mias = await q(`select id, name, code, nit from companies`);
ok('ve solo la suya, con nombre limpio y código', mias.length === 1 && mias[0].name === 'Farmacia Luz' && /^C[0-9A-F]{5}$/.test(mias[0].code), JSON.stringify(mias));
await err('no crea una segunda', REG, 'YA_TIENE_EMPRESA', ['Otra', 'otro']);
await as(U.owner); await err('el dueño general no usa esta puerta', REG, 'YA_TIENE_EMPRESA', ['Otra', 'otro']);
await as(U.caj); await err('personal con PIN no', REG, 'CUENTA_DE_PERSONAL', ['Otra', 'otro']);
await as(U.bod); await err('correo sin confirmar no', REG, 'CORREO_SIN_CONFIRMAR', ['Otra', 'otro']);
await as(null, 'anon'); await err('sin sesión no', REG, 'permission denied', ['Otra', 'otro']);
await as(U.ger2); const C2 = (await one(REG, ['Tienda Dos', 'abarroteria'])).id;

console.log('\n== Guía de inicio');
await as(U.ger);
const g = async () => (await one(`select public.getting_started($1) g`, [C])).g;
ok('empresa nueva: nada hecho', Object.values(await g()).every((v) => v === false), JSON.stringify(await g()));
await err('no ve la guía de otra empresa', `select public.getting_started($1)`, 'SIN_PERMISO', [C2]);

console.log('\n== Manda en la suya, no en las demás');
await raiz();
const lim = async (emp, u) => (await one(`select app.limit_value($1,'pago_proveedor_monto',$2) v`, [emp, u])).v;
ok('sin tope en su empresa', (await lim(C, U.ger)) === null);
ok('tope 0 en otra empresa', Number(await lim(C2, U.ger)) === 0);
ok('dueño general sigue sin tope', (await lim(E, U.owner)) === null);
await q(`insert into auth.users (id,email,raw_app_meta_data) values ($1,'50255550009@personal.evi.invalid',$2)`, [U.nuevo, { evi_personal: true, telefono: '50255550009', evi_company: C }]);
await as(U.ger);
await q(`select public.set_role_limit($1,'gerente','descuento_pct',7,'prueba')`, [C]);
await q(`select public.staff_check_create($1,'gerente')`, [C]);
await q(`select public.add_staff_member($1,$2,'gerente')`, [C, U.nuevo]);
ok('cambia límites y crea a su gerente', true);
ok('la guía marca «equipo»', (await g()).equipo === true);
await err('no cambia límites ajenos', `select public.set_role_limit($1,'gerente','descuento_pct',7,'x')`, 'SOLO_DUENO', [C2]);
await err('no cierra el mes ajeno', `select public.close_period($1,2026::smallint,1::smallint)`, 'SOLO_DUENO', [C2]);
await err('no ve a los gerentes de todos', `select public.owner_managers()`, 'SOLO_DUENO');
await err('no crea empresas por la puerta del dueño general', `select public.create_company('ZZ','Z','1','otro')`, 'SOLO_DUENO');
await err('no nombra a otro Dueño', `select public.add_staff_member($1,$2,'dueno')`, 'ROL_INVALIDO', [C, U.nuevo]);
ok('no se hace dueño general', (await db.query(`update user_profiles set is_owner=true where id=$1`, [U.ger]).then((r) => r.affectedRows === 0, () => true)));
await as(U.nuevo);
await raiz(); ok('el gerente conserva su tope', Number(await lim(C, U.nuevo)) > 0);
await as(U.nuevo);
await err('el gerente no cambia sus límites', `select public.set_role_limit($1,'gerente','descuento_pct',99,'x')`, 'SOLO_DUENO', [C]);

console.log('\n== Autorizaciones');
await raiz();
const pide = async (emp, u) => (await one(`insert into approval_requests (company_id, kind, document_type, document_id, payload_hash, amount, requested_by, reason) values ($1,'pago_proveedor','pago',gen_random_uuid(),'x',999999,$2,'p') returning id`, [emp, u])).id;
try {
  const a1 = await pide(C, U.ger); const a2 = await pide(C, U.nuevo);
  await as(U.ger); await q(`select public.decide_approval($1,true)`, [a1]); ok('el Dueño decide la suya', true);
  await as(U.nuevo); await err('el Gerente no se autoriza a sí mismo', `select public.decide_approval($1,true)`, 'NO_PUEDE_AUTORIZARSE', [a2]);
} catch (e) { ok('autorizaciones', false, e.message); }

console.log('\n== Tope diario');
await raiz();
await q(`insert into companies (code,name,nit,business_line) select 'T'||n,'t','CF','otro' from generate_series(1,40) n`);
const tarde = id('e9'); await alta(tarde, 'tarde@x.test'); await as(tarde);
await err('pasado el tope, avisa', REG, 'REGISTRO_LIMITE', ['Tarde', 'otro']);
console.log(`\n${pass} pasaron, ${fail} fallaron`);
process.exit(fail ? 1 : 0);
