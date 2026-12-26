// =====================================================================
// reportes.mjs — pruebas del reporte de negocio (49_reporte_negocio.sql)
// PROPÓSITO: Cargar supabase/erp/01-49 en PGlite y probar business_report:
//            horarios, categorías, margen, sin venta, frecuencias y permisos.
// POR QUÉ EXISTE: run.mjs solo carga 01-18 y este reporte lee muchas fases.
// DEPENDE DE: @electric-sql/pglite en la carpeta desde la que se corre.
// USADO EN:   node <repo>/supabase/erp/tests/reportes.mjs <repo>/supabase/erp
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
const loc = (await one(`select id from locations where company_id=$1 limit 1`, [E])).id;
const cat = (await one(`insert into categories (company_id,name) values ($1,'Bebidas') returning id`, [E])).id;
const producto = async (n, categoria) => {
  const p = (await one(`insert into products (company_id,kind,name,base_unit,category_id) values ($1,'presentacion',$2,'unidad',$3) returning id`, [E, n, categoria])).id;
  const v = (await one(`insert into product_variants (company_id,product_id,sku,name) values ($1,$2,$3,$3) returning id`, [E, p, n])).id;
  const pr = (await one(`insert into presentations (company_id,product_id,name,factor) values ($1,$2,'Unidad',1) returning id`, [E, p])).id;
  return { p, v, pr };
};
const coca = await producto('Coca', cat), arroz = await producto('Arroz', null), vela = await producto('Vela', null);
for (const [x, n, c] of [[coca, 10, 5], [vela, 4, 25]]) await q(`insert into variant_costs (company_id,variant_id,avg_cost,last_cost,qty_on_hand) values ($1,$2,$3,$3,$4)`, [E, x.v, c, n]);
const ana = (await one(`insert into customers (company_id,nit,name) values ($1,'CF','Ana') returning id`, [E])).id;
const cf = (await one(`insert into customers (company_id,nit,name) values ($1,'CF','Consumidor final') returning id`, [E])).id;
let n = 0;
const venta = async (cli, fecha, hora, lineas, estado = 'confirmada') => {
  const total = lineas.reduce((t, l) => t + l[1] * l[2], 0), costo = lineas.reduce((t, l) => t + l[1] * l[3], 0);
  const id = (await one(`insert into sales (company_id,number,status,customer_id,customer_nit,customer_name,location_id,total,subtotal,cost_total,business_date,confirmed_at,created_by,voided_at,void_reason)
    values ($1,$2,$3::text,$4,'CF','x',$5,$6::numeric,$6::numeric,$7,$8::date,($8::text||' '||$9::text)::timestamp at time zone 'America/Guatemala',$10,
            case when $3::text='anulada' then now() end, case when $3::text='anulada' then 'error' end) returning id`,
    [E, `V-${++n}`, estado, cli, loc, total, costo, fecha, hora, U.owner])).id;
  let i = 0;
  for (const [x, cant, precio, c] of lineas) await q(`insert into sale_lines (sale_id,line_no,presentation_id,variant_id,description,quantity,factor,list_price,unit_price,line_total,unit_cost) values ($1,$2,$3,$4,'x',$5,1,$6::numeric,$6::numeric,$7,$8)`, [id, ++i, x.pr, x.v, cant, precio, cant * precio, c]);
};
// 2026-11-02 es lunes; 2026-11-03, martes. Octubre es el período anterior.
await venta(ana, '2026-11-02', '17:30', [[coca, 2, 10, 5], [arroz, 1, 30, 20]]);
await venta(ana, '2026-11-03', '17:05', [[coca, 1, 10, 5]]);
await venta(cf, '2026-11-02', '23:59', [[arroz, 1, 30, 20]]);
await venta(cf, '2026-11-02', '08:00', [[arroz, 9, 30, 20]], 'anulada');
await venta(cf, '2026-10-20', '08:00', [[arroz, 1, 45, 20]]);
const sup = (await one(`insert into suppliers (company_id,nit,name) values ($1,'CF','Señorial') returning id`, [E])).id;
for (const [num, f] of [['R-1', '2026-11-01'], ['R-2', '2026-11-11']]) {
  const r = (await one(`insert into purchase_receipts (company_id,supplier_id,location_id,number,status,business_date,created_by) values ($1,$2,$3,$4,'confirmada',$5,$6) returning id`, [E, sup, loc, num, f, U.owner])).id;
  for (let k = 0; k < 2; k++) await q(`insert into purchase_receipt_lines (receipt_id,presentation_id,variant_id,quantity,factor,unit_cost) values ($1,$2,$3,10,1,5)`, [r, coca.pr, coca.v]);
}
const pedir = `select public.business_report($1,'2026-11-01','2026-11-30') r`;

console.log('\n== Dueño');
await as(U.owner);
const r = (await one(pedir, [E])).r;
ok('total 90, costo 55, 3 ventas (sin la anulada)', Number(r.total) === 90 && Number(r.costo) === 55 && r.ventas === 3, JSON.stringify([r.total, r.costo, r.ventas]));
ok('período anterior: 45', Number(r.antes.total) === 45 && r.antes.ventas === 1, JSON.stringify(r.antes));
ok('horario: lunes a las 17 suma 50', Number(r.horarios.find((h) => h.dia === 1 && h.hora === 17)?.total) === 50, JSON.stringify(r.horarios));
ok('hora de Guatemala: 23:59 sigue en lunes', r.horarios.some((h) => h.dia === 1 && h.hora === 23));
ok('categorías: Bebidas 30 y Sin categoría 60', Number(r.categorias.find((c) => c.categoria === 'Bebidas')?.total) === 30 && Number(r.categorias.find((c) => c.categoria === 'Sin categoría')?.total) === 60, JSON.stringify(r.categorias));
const c = r.productos.find((x) => x.producto === 'Coca');
ok('Coca: 3 unidades, 2 ventas, 2 días, existencia 10, costo 15', Number(c?.unidades) === 3 && c.ventas === 2 && c.dias === 2 && Number(c.existencia) === 10 && Number(c.costo) === 15, JSON.stringify(c));
ok('sin venta: solo Vela, Q100', r.sin_venta.length === 1 && Number(r.sin_venta[0].valor) === 100, JSON.stringify(r.sin_venta));
ok('clientes: Ana 2 veces, sin Consumidor final', r.clientes.length === 1 && r.clientes[0].veces === 2, JSON.stringify(r.clientes));
ok('proveedor: 2 compras aunque tengan 2 líneas, Q224 con IVA', r.proveedores[0]?.veces === 2 && Number(r.proveedores[0].total) === 224, JSON.stringify(r.proveedores));
const v = (await one(`select public.business_report($1,'2025-01-01','2025-01-31') r`, [E])).r;
ok('sin ventas: listas vacías, no null', v.productos.length === 0 && v.horarios.length === 0 && v.clientes.length === 0 && Number(v.total) === 0);
await err('período al revés', `select public.business_report($1,'2026-11-30','2026-11-01')`, 'PERIODO_INVALIDO', [E]);
await err('más de un año', `select public.business_report($1,'2024-01-01','2026-11-01')`, 'PERIODO_INVALIDO', [E]);

console.log('\n== Permisos');
await as(U.caj);
await err('cajero no entra', pedir, 'SIN_PERMISO', [E]);
await as(U.ext);
await err('ajeno no entra', pedir, 'SIN_PERMISO', [E]);
await as(null);
await db.exec('set role anon');
await err('sin sesión no ejecuta', pedir, 'permission denied', [E]);

console.log(`\n${pass} pasaron, ${fail} fallaron`);
process.exit(fail ? 1 : 0);
