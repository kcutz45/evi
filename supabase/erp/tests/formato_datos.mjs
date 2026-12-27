// =====================================================================
// formato_datos.mjs — cómo se escriben los nombres y el código interno
// PROPÓSITO: Probar 55_formato_datos.sql: nombres, código automático y permisos.
// POR QUÉ EXISTE: Prueba con cliente del 27-dic-2026.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/formato_datos.mjs <repo>/supabase/erp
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
for (const f of fs.readdirSync(dir).filter((x) => /^\d\d_.*\.sql$/.test(x) && !x.startsWith('00')).sort()) await correr(f);
await correr('55_formato_datos.sql');

let pass = 0, fail = 0;
const ok = (n, c, d = '') => { if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, d); } };
const q = async (s, p) => (await db.query(s, p)).rows;
const one = async (s, p) => (await q(s, p))[0];
const falla = async (n, s, p, codigo) => q(s, p).then(() => ok(n, false, 'no falló'), (e) => ok(n, e.message.includes(codigo), e.message));
const as = async (uid) => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); ${uid ? 'set role authenticated;' : ''}`);
const id = (n) => `00000000-0000-0000-0000-0000000000${n}`;
const U = { owner: id('a0'), ven: id('b1'), ajeno: id('d1') };
for (const [n, u] of Object.entries(U)) await q(`insert into auth.users (id,email) values ($1,$2)`, [u, `${n}@evi.test`]);
await q(`select app.set_owner('owner@evi.test')`);
await as(U.owner);
const E = (await one(`select public.create_company('FAR','Farmacia','1','farmacia') id`)).id;
const E2 = (await one(`select public.create_company('OTR','Otra','2','otro') id`)).id;
await q(`select public.set_member($1,$2,'vendedor',true)`, [E, U.ven]);


const crear = async (name, extra = {}) => {
  const r = await one(`select public.create_product($1,$2,$3) id`, [E, crypto.randomUUID(), JSON.stringify({ kind: 'presentacion', name, base_unit: 'unidad',
    presentations: [{ name: 'Unidad', factor: 1 }], ...extra })]);
  return one(`select p.name, p.brand, v.name variante, v.sku, p.id from products p join product_variants v on v.product_id=p.id where p.id=$1 order by v.created_at limit 1`, [r.id]);
};
const guardar = (n, p, d) => q(`select public.save_data_format($1,$2,$3,$4)`, [E, n, p, d]);
const leer = async () => (await one(`select public.get_data_format($1) f`, [E])).f;

console.log('\n== Sin elegir, igual que antes');
let p = await crear('  jarabe DE miel ');
ok('nombre como se escribió y P-000001', p.name === 'jarabe DE miel' && p.sku === 'P-000001', JSON.stringify(p));
ok('avisa que no se ha elegido', (await leer()).nombres === null && (await leer()).siguiente === 'P-000002');

console.log('\n== Primera letra');
await db.exec('reset role');
for (const [a, b] of [
  ['DICLOFENACO SÓDICO 500 MG', 'Diclofenaco Sódico 500 mg'], ['diclofenaco 500MG', 'Diclofenaco 500MG'], ['DICLOFENACO 500MG', 'Diclofenaco 500mg'],
  ['farmacia  de la SALUD', 'Farmacia de la Salud'], ['VITAMINA E', 'Vitamina E'], ['vitamina b12', 'Vitamina B12'], ['Cable USB', 'Cable USB'],
  ['DISTRIBUIDORA LÓPEZ, S.A.', 'Distribuidora López, S.A.'], ['ÁCIDO FÓLICO', 'Ácido Fólico'], ['jarabe 250 MG/5 ML', 'Jarabe 250 mg/5 ml'],
  ['coca-cola 2L', 'Coca-Cola 2L'], ['ñoquis (caja)', 'Ñoquis (Caja)'], ['la bendición', 'La Bendición'], ['', '']]) {
  const r = (await one(`select app.format_name($1,'titulo') r`, [a])).r;
  ok(`${a} → ${b}`, r === b, r);
  ok('  aplicarlo dos veces no cambia nada', (await one(`select app.format_name($1,'titulo') r`, [r])).r === r);
}
await as(U.owner);

console.log('\n== Al guardar');
await guardar('titulo', 'far', 4);
p = await crear('IBUPROFENO 400 MG', { brand: 'GENFAR' });
ok('producto, marca y variante', p.name === 'Ibuprofeno 400 mg' && p.brand === 'Genfar' && p.variante === p.name, JSON.stringify(p));
ok('código con el formato elegido', p.sku === 'FAR-0002', p.sku);
await crear('uno', { sku: 'far-0003' });
ok('la vista previa salta el código ocupado', (await leer()).siguiente === 'FAR-0004');
ok('y el código automático también', (await crear('dos')).sku === 'FAR-0004');
ok('la numeración sigue después', (await crear('tres')).sku === 'FAR-0005');
const cli = (await one(`select public.save_customer($1,null,$2) id`, [E, JSON.stringify({ nombre: 'ANA MORALES' })])).id;
ok('cliente', (await one(`select name from customers where id=$1`, [cli])).name === 'Ana Morales');
const prov = (await one(`insert into suppliers (company_id,nit,name) values ($1,'111111','DROGUERÍA CENTRAL') returning id, name`, [E]));
ok('proveedor', prov.name === 'Droguería Central', prov.name);
await guardar('mayusculas', '', 3);
await q(`update suppliers set phone='5555' where id=$1`, [prov.id]);
ok('cambiar el teléfono no renombra', (await one(`select name from suppliers where id=$1`, [prov.id])).name === 'Droguería Central');
p = await crear('ácido fólico 5 mg');
ok('mayúsculas y código solo de números', p.name === 'ÁCIDO FÓLICO 5 MG' && p.sku === '006', JSON.stringify(p));
await guardar('minusculas', 'A', 3);
ok('minúsculas', (await crear('ALCOHOL')).name === 'alcohol');
await guardar('libre', 'A', 3);
ok('como se escriba', (await crear('AlCoHoL gel')).name === 'AlCoHoL gel');
await db.exec('reset role');
await q(`update document_sequences set next_value=1000 where company_id=$1 and doc_type='P'`, [E]);
await as(U.owner);
ok('al pasar de los dígitos no se corta', (await crear('mil')).sku === 'A-1000');
await db.exec('reset role');
ok('los demás documentos siguen igual', (await one(`select app.next_number($1,'V') n`, [E])).n === 'V-000001');
await as(U.owner);
ok('otra empresa no cambia', (await one(`select public.get_data_format($1) f`, [E2])).f.nombres === null);

console.log('\n== Vista previa y número inicial');
const desde = (n) => q(`select public.save_data_format($1,'titulo','T',4,$2)`, [E, n]);
await desde(500);
ok('la vista previa muestra el número elegido', (await leer()).siguiente === 'T-0500');
const previa = async (t) => (await one(`select public.preview_data_format($1,$2) r`, [E, t])).r;
const vista = await previa(['PARACETAMOL 500 MG', '', 'BAYER']);
p = await crear('PARACETAMOL 500 MG', { brand: 'BAYER' });
ok('lo guardado es igual a la vista previa', p.name === vista[0] && vista[1] === '' && p.brand === vista[2] && p.sku === 'T-0500', JSON.stringify([p, vista]));
await guardar('titulo', 'T', 4);
ok('guardar sin número no reinicia la cuenta', (await leer()).siguiente === 'T-0501');
await desde(500);
ok('volver a un número usado lo salta', (await crear('otro más')).sku === 'T-0501');
await falla('el número empieza en 1 o más', `select public.save_data_format($1,'titulo','T',4,0)`, [E], 'FORMATO_INVALIDO');
await guardar('libre', 'A', 3);

console.log('\n== Permisos');
await falla('formato inválido', `select public.save_data_format($1,'otro','P',6)`, [E], 'FORMATO_INVALIDO');
await falla('letras con símbolos', `select public.save_data_format($1,'titulo','P-*',6)`, [E], 'FORMATO_INVALIDO');
await as(U.ven);
ok('el vendedor lo lee', (await leer()).prefijo === 'A');
await falla('el vendedor no lo cambia', `select public.save_data_format($1,'titulo','P',6)`, [E], 'SIN_PERMISO');
await as(U.ajeno);
await falla('un ajeno no lo lee', `select public.get_data_format($1)`, [E], 'SIN_PERMISO');

await falla('ni usa la vista previa', `select public.preview_data_format($1,array['x'])`, [E], 'SIN_PERMISO');

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
