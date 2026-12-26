// =====================================================================
// catalogo_proveedor.mjs — pruebas de 50 (visitadores), 51 y 52 (presentaciones)
// PROPÓSITO: Cargar supabase/erp completo en PGlite y probar permisos,
//            aislamiento por empresa y las reglas para quitar una presentación.
// POR QUÉ EXISTE: run.mjs solo carga 01-18.
// DEPENDE DE: @electric-sql/pglite en la carpeta desde la que se corre.
// USADO EN:   node <repo>/supabase/erp/tests/catalogo_proveedor.mjs <repo>/supabase/erp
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
const as = async (uid) => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); ${uid ? 'set role authenticated;' : ''}`);
const err = async (n, s, code, p) => { try { await db.query(s, p); ok(n, false, '(no falló)'); } catch (e) { ok(n, e.message.includes(code), '→ ' + e.message); } };
const U = { owner: '00000000-0000-0000-0000-0000000000a0', bod: '00000000-0000-0000-0000-0000000000a1', caj: '00000000-0000-0000-0000-0000000000a2', ext: '00000000-0000-0000-0000-0000000000a3' };
await as(null);
for (const [n, id] of Object.entries(U)) await q(`insert into auth.users (id, email) values ($1,$2)`, [id, `${n}@evi.test`]);
await q(`select app.set_owner('owner@evi.test')`);
await as(U.owner);
const E = (await one(`select public.create_company('ABA','Abarrotería','1234567','abarroteria') id`)).id;
await q(`select public.set_member($1,$2,'bodeguero',true)`, [E, U.bod]);
await q(`select public.set_member($1,$2,'cajero',true)`, [E, U.caj]);
await as(null);
await as(U.owner);
const E2 = (await one(`select public.create_company('OTRA','Otra','7654321','abarroteria') id`)).id;
await as(null);
for (const f of ['50_visitadores.sql', '51_quitar_presentacion.sql', '52_guardar_presentacion.sql']) await db.exec(fs.readFileSync(path.join(dir, f), 'utf8'));
ok('50 a 52 se pueden correr dos veces', true);
const prov = async (c) => (await one(`insert into suppliers (company_id,nit,name) values ($1,'CF','La Fe') returning id`, [c])).id;
const P = await prov(E), P2 = await prov(E2);

console.log('== Visitadores');
const alta = `insert into supplier_visitors (company_id,supplier_id,name,phone,product_line,visit_days) values ($1,$2,$3,'5555 0000','Lácteos','{1,4}') returning id`;
await as(U.owner);
const v1 = (await one(alta, [E, P, 'Ana'])).id;
await one(alta, [E, P, 'Luis']);
ok('un proveedor tiene varios', (await q(`select id from supplier_visitors where supplier_id=$1`, [P])).length === 2);
await q(`update supplier_visitors set archived=true where id=$1`, [v1]);
ok('se archiva', (await one(`select archived a from supplier_visitors where id=$1`, [v1])).a);
await err('no acepta el proveedor de otra empresa', alta, 'supplier_visitors_supplier_fk', [E, P2, 'X']);
await err('no acepta un día 8', `insert into supplier_visitors (company_id,supplier_id,name,visit_days) values ($1,$2,'X','{8}')`, 'visit_days', [E, P]);
await err('no acepta nombre vacío', alta, 'name', [E, P, '  ']);
await err('no se cambia de proveedor', `update supplier_visitors set supplier_id=$2 where id=$1`, 'permission denied', [v1, P2]);
await err('no se borra', `delete from supplier_visitors where id=$1`, 'permission denied', [v1]);
await as(U.caj);
ok('el cajero los ve', (await q(`select id from supplier_visitors`)).length === 2);
await err('el cajero no agrega', alta, 'row-level security', [E, P, 'X']);
ok('el cajero no cambia', (await q(`update supplier_visitors set name='X' where id=$1 returning id`, [v1])).length === 0);
await as(U.ext);
ok('un ajeno no ve nada', (await q(`select id from supplier_visitors`)).length === 0);
await err('un ajeno no agrega', alta, 'row-level security', [E, P, 'X']);

console.log('== Quitar presentación');
await as(null);
const prod = (await one(`insert into products (company_id,kind,name,base_unit) values ($1,'presentacion','Aceite','unidad') returning id`, [E])).id;
const vari = (await one(`insert into product_variants (company_id,product_id,sku,name) values ($1,$2,'AC','Aceite') returning id`, [E, prod])).id;
const pres = async (n, f) => (await one(`insert into presentations (company_id,product_id,name,factor) values ($1,$2,$3,$4) returning id`, [E, prod, n, f])).id;
const bot = await pres('Botella', 1), caja = await pres('Caja de 12', 12), fardo = await pres('Fardo', 6), medio = await pres('Medio', 3);
const lista = (await one(`select id from price_lists where company_id=$1 and is_default`, [E])).id;
await q(`insert into prices (company_id,price_list_id,presentation_id,min_qty,price) values ($1,$2,$3,1,262)`, [E, lista, caja]);
await q(`insert into barcodes (company_id,code,presentation_id) values ($1,'7501234567890',$2)`, [E, caja]);
await q(`update products set pos_scan_presentation_id=$2 where id=$1`, [prod, caja]);
const promo = (await one(`insert into promotions (company_id,name,kind,value,status,starts_at,ends_at,created_by) values ($1,'Combo sol','porcentaje',10,'borrador',now(),now()+interval '1 day',$2) returning id`, [E, U.owner])).id;
await q(`insert into promotion_items (promotion_id,presentation_id,quantity) values ($1,$2,1)`, [promo, fardo]);
const ped = (await one(`insert into purchase_orders (company_id,supplier_id,number,status,created_by) values ($1,$2,'PE-000009','confirmada',$3) returning id`, [E, P, U.owner])).id;
await q(`insert into purchase_order_lines (order_id,presentation_id,variant_id,quantity,factor,unit_cost) values ($1,$2,$3,2,3,10)`, [ped, medio, vari]);
const quitar = `select public.remove_presentation($1,$2)`;
await as(U.caj); await err('el cajero no quita', quitar, 'SIN_PERMISO', [E, caja]);
await as(U.ext); await err('un ajeno no quita', quitar, 'SIN_PERMISO', [E, caja]);
await as(null); await err('sin sesión no quita', quitar, '', [E, caja]);
await as(U.owner);
await err('no se quita desde otra empresa', quitar, 'PRESENTACION_INVALIDA', [E2, caja]);
await err('no se quita la unidad base', quitar, 'PRESENTACION_BASE', [E, bot]);
await err('no se quita si está en un combo', quitar, 'Combo sol', [E, fardo]);
await err('no se quita si está en un pedido', quitar, 'PE-000009', [E, medio]);
await q(quitar, [E, caja]);
ok('la caja ya no está vigente', (await one(`select valid_to v from presentations where id=$1`, [caja])).v !== null);
ok('la fila se conserva para el historial', (await one(`select name n from presentations where id=$1`, [caja])).n === 'Caja de 12');
ok('sus precios se cierran', (await q(`select 1 from prices where presentation_id=$1 and valid_to is null`, [caja])).length === 0);
ok('su código queda libre', (await q(`select 1 from barcodes where code='7501234567890' and valid_to is null`)).length === 0);
ok('ya no se ofrece al escanear', (await one(`select pos_scan_presentation_id x from products where id=$1`, [prod])).x === null);
ok('las demás siguen', (await q(`select 1 from presentations where product_id=$1 and valid_to is null`, [prod])).length === 3);
await err('no se quita dos veces', quitar, 'PRESENTACION_INVALIDA', [E, caja]);
await as(null);
ok('queda en el historial de cambios', (await q(`select 1 from audit_log where action='presentacion.quitar'`)).length === 1);

console.log('== Guardar presentación');
await as(null);
await q(`insert into variant_costs (company_id,variant_id,avg_cost,last_cost,qty_on_hand) values ($1,$2,16,16,5)`, [E, vari]);
let clave = 0;
const guardar = `select public.save_presentation($1,$2,$3) id`;
const datos = (x, k = ++clave) => [E, `00000000-0000-0000-0000-${String(k).padStart(12, '0')}`, JSON.stringify({ product_id: prod, ...x })];
await as(U.caj); await err('el cajero no agrega', guardar, 'SIN_PERMISO', datos({ name: 'Caja', factor: 24 }));
await as(U.ext); await err('un ajeno no agrega', guardar, 'SIN_PERMISO', datos({ name: 'Caja', factor: 24 }));
await as(U.owner);
const nueva = datos({ name: 'Caja', factor: 12, price: 262 });
const c1 = (await one(guardar, nueva)).id;
ok('agrega con su precio', Number((await one(`select price p from prices where presentation_id=$1 and valid_to is null`, [c1])).p) === 262);
ok('repetir el mismo intento no duplica', (await one(guardar, nueva)).id === c1);
await err('no repite el nombre', guardar, 'PRESENTACION_REPETIDA', datos({ name: ' caja ', factor: 6 }));
await err('no acepta contenido 0', guardar, 'CONTENIDO_INVALIDO', datos({ name: 'Cero', factor: 0 }));
await err('no acepta contenido vacío', guardar, 'CONTENIDO_INVALIDO', datos({ name: 'Nada' }));
await err('no acepta precio bajo costo', guardar, 'PRECIO_BAJO_COSTO', datos({ name: 'Barata', factor: 12, price: 100 }));
await err('no se usa el producto de otra empresa', guardar, 'PRODUCTO_INVALIDO', [E2, datos({})[1], JSON.stringify({ product_id: prod, name: 'X', factor: 2 })]);
ok('cambiar solo el nombre conserva la fila', (await one(guardar, datos({ presentation_id: c1, name: 'Caja grande', factor: 12 }))).id === c1);
await as(null);
await q(`insert into barcodes (company_id,code,presentation_id) values ($1,'7501234567890',$2)`, [E, c1]);
await q(`update products set pos_scan_presentation_id=$2 where id=$1`, [prod, c1]);
await as(U.owner);
await err('24 al mismo precio queda bajo el costo', guardar, 'PRECIO_BAJO_COSTO', datos({ presentation_id: c1, name: 'Caja grande', factor: 24 }));
ok('si falla no cambia nada', (await one(`select valid_to v from presentations where id=$1`, [c1])).v === null);
const c2 = (await one(guardar, datos({ presentation_id: c1, name: 'Caja de 10', factor: 10 }))).id;
const v2 = await one(`select factor f, replaces_id r, valid_to v from presentations where id=$1`, [c2]);
ok('corregir el contenido crea otra vigente', c2 !== c1 && Number(v2.f) === 10 && v2.r === c1 && v2.v === null);
ok('la anterior conserva su contenido', Number((await one(`select factor f from presentations where id=$1 and valid_to is not null`, [c1])).f) === 12);
ok('el precio pasa a la nueva', Number((await one(`select price p from prices where presentation_id=$1 and valid_to is null`, [c2])).p) === 262);
ok('el código pasa a la nueva', (await one(`select presentation_id p from barcodes where code='7501234567890' and valid_to is null`)).p === c2);
ok('sigue siendo la forma habitual', (await one(`select pos_scan_presentation_id p from products where id=$1`, [prod])).p === c2);
await err('la base siempre contiene 1', guardar, 'PRESENTACION_BASE_CONTENIDO', datos({ presentation_id: bot, name: 'Botella', factor: 2 }));
await err('no se corrige si está en un combo', guardar, 'Combo sol', datos({ presentation_id: fardo, name: 'Fardo', factor: 8 }));
await err('no se corrige si está en un pedido', guardar, 'PE-000009', datos({ presentation_id: medio, name: 'Medio', factor: 4 }));
await err('no se corrige una ya cerrada', guardar, 'PRESENTACION_INVALIDA', datos({ presentation_id: c1, name: 'Otra', factor: 5 }));

console.log(`\n${pass} pasaron, ${fail} fallaron`);
process.exit(fail ? 1 : 0);
