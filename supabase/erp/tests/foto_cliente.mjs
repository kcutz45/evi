// =====================================================================
// foto_cliente.mjs — pruebas de 56_foto_cliente.sql
// PROPÓSITO: Probar que la foto de un cliente solo la ve su empresa y solo
//            la cambia quien puede editar clientes.
// POR QUÉ EXISTE: es dato personal y el SQL se corre a mano en la base real.
//            Storage se imita con sus dos tablas; lo que se prueba son las reglas.
// DEPENDE DE: @electric-sql/pglite en la carpeta desde la que se corre.
// USADO EN:   node <repo>/supabase/erp/tests/foto_cliente.mjs <repo>/supabase/erp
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
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, unique (bucket_id, name));
  alter table storage.objects enable row level security;
  grant usage on schema storage to authenticated, anon;
  grant select, insert, update, delete on storage.objects to authenticated, anon;
`);
const leer = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
for (const f of fs.readdirSync(dir).filter((x) => /^\d\d_.*\.sql$/.test(x)).sort()) {
  try { await db.exec(leer(f)); } catch (e) { console.log('ERROR en', f, e.message); process.exit(1); }
}
await db.exec(leer('56_foto_cliente.sql')); // re-ejecutable
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, x); } };
const q = async (s, p) => (await db.query(s, p)).rows;
const as = async (uid, rol = 'authenticated') => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); ${uid || rol === 'anon' ? `set role ${rol};` : ''}`);
const id = (n) => `00000000-0000-0000-0000-0000000000${n}`;
const U = { owner: id('a0'), luz: id('b1'), dos: id('b2'), bodega: id('c1') };
for (const [k, u] of Object.entries(U)) await q(`insert into auth.users (id,email) values ($1,$2)`, [u, `${k}@x.test`]);
await q(`select app.set_owner('owner@x.test')`);
const crear = async (u, n) => { await as(u); return (await q(`select public.register_my_company($1,'farmacia') id`, [n]))[0].id; };
const cliente = async (e, n) => (await q(`select public.save_customer($1,null,$2) id`, [e, { nombre: n }]))[0].id;
const A = await crear(U.luz, 'Luz'); const ca = await cliente(A, 'Ana');
const B = await crear(U.dos, 'Dos'); const cb = await cliente(B, 'Beto');
await as(null);
const rol = (await q(`select r.code from public.roles r where not exists (select 1 from public.role_permissions p
  where p.role_code = r.code and p.permission_code = 'clientes.editar') and r.code <> 'dueno' order by 1 limit 1`))[0].code;
await q(`insert into public.company_members (company_id,user_id,role_code) values ($1,$2,$3)`, [A, U.bodega, rol]);

const poner = (n, b = 'fotos-clientes') => q(`insert into storage.objects (bucket_id,name) values ($1,$2) returning id`, [b, n]);
const niega = async (n, nombre, b) => { try { await poner(nombre, b); ok(n, false, '(se aceptó)'); } catch (e) { ok(n, e.message.includes('row-level security'), e.message); } };
const ve = async () => (await q(`select name from storage.objects`)).length;

const almacen = (await q(`select * from storage.buckets`))[0];
ok('almacén privado, solo JPG y 1 MB', almacen.public === false && Number(almacen.file_size_limit) === 1048576 && almacen.allowed_mime_types.join() === 'image/jpeg');
await as(U.luz);
await poner(`${A}/${ca}.jpg`); ok('pone la foto de su cliente', (await ve()) === 1);
await niega('no pone en otra empresa', `${B}/${cb}.jpg`);
await niega('no pone un cliente ajeno en su carpeta', `${A}/${cb}.jpg`);
await niega('no acepta otros nombres', `${A}/${ca}.png`);
await niega('no acepta rutas raras', `${A}/../${ca}.jpg`);
await niega('no abre otros almacenes', `${A}/${ca}.jpg`, 'otro');
await as(U.dos);
ok('otra empresa no la ve', (await ve()) === 0);
ok('otra empresa no la quita', (await q(`delete from storage.objects returning id`)).length === 0);
await as(U.bodega);
ok(`un miembro sin permiso (${rol}) la ve`, (await ve()) === 1);
ok('pero no la quita', (await q(`delete from storage.objects returning id`)).length === 0);
ok('ni la cambia', (await q(`update storage.objects set name = name returning id`)).length === 0);
await as(null, 'anon'); ok('sin sesión no se ve', (await ve()) === 0);
await as(U.luz); ok('quien edita clientes la quita', (await q(`delete from storage.objects returning id`)).length === 1);
console.log(`\n${pass} pasaron, ${fail} fallaron`);
process.exit(fail ? 1 : 0);
