// =====================================================================
// sugerencias_datos.mjs — prueba de pruebas/sugerencias_{preparar,deshacer}.sql
// PROPÓSITO: Comprobar en PGlite que «preparar» deja bajo el mínimo solo
//            lo comprado (sin tocar existencias) y que «deshacer» lo
//            devuelve todo como estaba y borra el respaldo.
// POR QUÉ EXISTE: esos SQL se corren a mano en la base real; antes hay
//            que saber que no rompen nada.
// DEPENDE DE: @electric-sql/pglite en la carpeta desde la que se corre.
// USADO EN:   node <repo>/supabase/erp/tests/sugerencias_datos.mjs <repo>/supabase/erp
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
                           raw_app_meta_data jsonb default '{}', deleted_at timestamptz);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
  grant usage on schema public to authenticated;
`);
for (const f of fs.readdirSync(dir).filter((x) => /^\d\d_.*\.sql$/.test(x)).sort()) {
  try { await db.exec(fs.readFileSync(path.join(dir, f), 'utf8')); }
  catch (e) { console.log('ERROR en', f, e.message); process.exit(1); }
}
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, x); } };
const q = async (s, p) => (await db.query(s, p)).rows;
const one = async (s, p) => (await q(s, p))[0];
const owner = '00000000-0000-0000-0000-0000000000a0';
await q(`insert into auth.users (id, email) values ($1,'owner@evi.test')`, [owner]);
await q(`select app.set_owner('owner@evi.test')`);
await db.exec(`select set_config('request.jwt.claim.sub', '${owner}', false); set role authenticated;`);
const E = (await one(`select public.create_company('DK','Deposito Kandy','1234567','abarroteria') id`)).id;
await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);

const sup = (await one(`insert into suppliers (company_id,nit,name) values ($1,'CF','La Paz') returning id`, [E])).id;
const loc = (await one(`select id from locations where company_id=$1 and kind='interna' limit 1`, [E])).id;
const prov = (await one(`select id from locations where company_id=$1 and kind='proveedor' limit 1`, [E])).id;
const producto = async (nombre, sku, min, hay) => {
  const p = (await one(`insert into products (company_id,kind,name,base_unit) values ($1,'presentacion',$2,'unidad') returning id`, [E, nombre])).id;
  const v = (await one(`insert into product_variants (company_id,product_id,sku,name,min_stock) values ($1,$2,$3,$4,$5) returning id`, [E, p, sku, nombre, min])).id;
  const pr = (await one(`insert into presentations (company_id,product_id,name,factor) values ($1,$2,'Unidad',1) returning id`, [E, p])).id;
  if (hay > 0) await q(`insert into stock_levels (company_id,variant_id,location_id,quantity) values ($1,$2,$3,$4)`, [E, v, loc, hay]);
  // Lo que está en la ubicación «proveedor» (virtual) no cuenta como existencia.
  if (prov) await q(`insert into stock_levels (company_id,variant_id,location_id,quantity) values ($1,$2,$3,-50)`, [E, v, prov]);
  return { v, pr };
};
const A = await producto('Agotado', 'A1', 0, 0);
const B = await producto('Con 30', 'B1', 5, 30);
const C = await producto('Mínimo alto', 'C1', 100, 10);
const D = await producto('Nunca comprado', 'D1', 3, 0);
const r = (await one(`insert into purchase_receipts (company_id,supplier_id,location_id,number,status,business_date,created_by) values ($1,$2,$3,'R-1','confirmada',app.gt_today(),$4) returning id`, [E, sup, loc, owner])).id;
for (const x of [A, B, C]) await q(`insert into purchase_receipt_lines (receipt_id,presentation_id,variant_id,quantity,factor,unit_cost) values ($1,$2,$3,1,1,10)`, [r, x.pr, x.v]);
const min = async (x) => Number((await one(`select min_stock m from product_variants where id=$1`, [x.v])).m);
const stock = async () => Number((await one(`select sum(quantity) s from stock_levels where company_id=$1`, [E])).s);
const antes = await stock();

console.log('\n== Preparar');
await db.exec(fs.readFileSync(path.join(dir, 'pruebas', 'sugerencias_preparar.sql'), 'utf8'));
ok('agotado: mínimo 12', await min(A) === 12, await min(A));
ok('con 30: mínimo 42', await min(B) === 42, await min(B));
ok('mínimo más alto se respeta (100)', await min(C) === 100, await min(C));
ok('nunca comprado no se toca (3)', await min(D) === 3, await min(D));
ok('existencias sin cambio', await stock() === antes);
ok('respaldo guardado (3 variantes)', Number((await one(`select count(*) n from prueba.minimos_originales`)).n) === 3);

console.log('\n== Correrlo dos veces guarda el original de la primera');
await db.exec(fs.readFileSync(path.join(dir, 'pruebas', 'sugerencias_preparar.sql'), 'utf8'));
ok('respaldo del agotado sigue en 0', Number((await one(`select min_stock m from prueba.minimos_originales where variant_id=$1`, [A.v])).m) === 0);

console.log('\n== La API no ve el respaldo');
await db.exec(`set role authenticated;`);
try { await q(`select * from prueba.minimos_originales`); ok('authenticated no lee prueba.*', false); }
catch (e) { ok('authenticated no lee prueba.*', /permission denied/.test(e.message), e.message); }
await db.exec(`reset role;`);

console.log('\n== Deshacer');
await db.exec(fs.readFileSync(path.join(dir, 'pruebas', 'sugerencias_deshacer.sql'), 'utf8'));
ok('agotado vuelve a 0', await min(A) === 0);
ok('con 30 vuelve a 5', await min(B) === 5);
ok('mínimo alto sigue en 100', await min(C) === 100);
ok('esquema prueba borrado', (await q(`select 1 from information_schema.schemata where schema_name='prueba'`)).length === 0);

console.log('\n== Empresa mal escrita: no cambia nada');
const mal = fs.readFileSync(path.join(dir, 'pruebas', 'sugerencias_preparar.sql'), 'utf8').replace("'Deposito Kandy'", "'No existe'");
try { await db.exec(mal); ok('falla con aviso', false); } catch (e) { ok('falla con aviso', e.message.includes('Revisá el nombre'), e.message); }
ok('mínimos sin tocar', await min(B) === 5);

console.log(`\n${pass} pasaron, ${fail} fallaron`);
process.exit(fail ? 1 : 0);
