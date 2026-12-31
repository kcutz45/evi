// =====================================================================
// ver_inventario.mjs — las existencias se ven según el permiso
// PROPÓSITO: Probar 76_ver_inventario.sql: al correrlo nadie pierde nada; a
//            quien se le quita no las lee, y puede seguir vendiendo.
// POR QUÉ EXISTE: Pedido del dueño (31-dic-2026): separar ver de editar.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/ver_inventario.mjs <repo>/supabase/erp
//             REAL=1: sin 58 ni 64. ANTES=1: sin 76 (debe fallar).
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
const fuera = [...(process.env.REAL ? ['58', '64'] : []), ...(process.env.ANTES ? ['76'] : [])];
for (const f of fs.readdirSync(dir).filter((x) => /^\d\d_.*\.sql$/.test(x) && !x.startsWith('00') && !fuera.includes(x.slice(0, 2))).sort()) await correr(f);
if (process.env.ANTES) await db.exec(`insert into permissions values ('inventario.ver', 'x')`);
else await correr('76_ver_inventario.sql');   // se puede volver a correr

let pass = 0, fail = 0;
const ok = (n, c, d = '') => { if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, d); } };
const q = async (s, p) => (await db.query(s, p)).rows;
const one = async (s, p) => (await q(s, p))[0];
const falla = async (n, s, p, codigo) => q(s, p).then(() => ok(n, false, 'no falló'), (e) => ok(n, e.message.includes(codigo), e.message));
const as = async (uid) => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); ${uid ? 'set role authenticated;' : ''}`);
const id = (n) => `00000000-0000-0000-0000-0000000000${n}`;
const U = { owner: id('a0'), ger: id('b1'), caj: id('b2'), bod: id('b3'), ven: id('b4'), con: id('b5'), reg: id('b6'), ajeno: id('d1') };
for (const [n, u] of Object.entries(U)) await q(`insert into auth.users (id,email) values ($1,$2)`, [u, `${n}@evi.test`]);
await q(`select app.set_owner('owner@evi.test')`);
await as(U.owner);
const E = (await one(`select public.create_company('FAR','Farmacia','1','farmacia') id`)).id;
const E2 = (await one(`select public.create_company('OTR','Otra','2','otro') id`)).id;
for (const [u, r] of [[U.ger, 'gerente'], [U.caj, 'cajero'], [U.bod, 'bodeguero'], [U.ven, 'vendedor'], [U.con, 'contador'], [U.reg, 'regente']]) await q(`select public.set_member($1,$2,$3,true)`, [E, u, r]);
await q(`select public.set_member($1,$2,'cajero',true)`, [E2, U.ajeno]);
const loc = async (c) => (await one(`select id from locations where company_id=$1 and code=$2`, [E, c])).id;
const tienda = await loc('TIENDA'), bodega = await loc('BODEGA');
const publico = (await one(`select id from price_lists where company_id=$1 and is_default`, [E])).id;
const k = () => crypto.randomUUID();
const j = JSON.stringify;
const p = (await one(`insert into products (company_id,kind,name,base_unit) values ($1,'presentacion','Agua','unidad') returning id`, [E])).id;
const v = (await one(`insert into product_variants (company_id,product_id,sku,name) values ($1,$2,'A','A') returning id`, [E, p])).id;
const u = (await one(`insert into presentations (company_id,product_id,name,factor) values ($1,$2,'Unidad',1) returning id`, [E, p])).id;
await q(`insert into prices (company_id,price_list_id,presentation_id,price) values ($1,$2,$3,10)`, [E, publico, u]);
const sup = (await one(`insert into suppliers (company_id,nit,name) values ($1,'111111','Dist') returning id`, [E])).id;
await q(`select public.confirm_purchase_receipt($1,$2,$3)`, [E, k(), j({ supplier_id: sup, location_id: tienda, lines: [{ presentation_id: u, variant_id: v, quantity: 100, unit_cost: 6, cost_as_paid: true }] })]);
await q(`select public.confirm_inventory_document($1,$2,$3)`, [E, k(), j({ kind: 'traslado', location_id: tienda, to_location_id: bodega, reason: 'prueba', lines: [{ variant_id: v, quantity: 5 }] })]);
const caja = (await one(`select id from cash_registers where company_id=$1 limit 1`, [E]))?.id
  ?? (await one(`insert into cash_registers (company_id,name,location_id) values ($1,'Caja 1',$2) returning id`, [E, tienda])).id;

const TABLAS = ['stock_levels', 'inventory_documents', 'inventory_document_lines'];
const ver = async (quien) => {
  await as(quien);
  const r = { entradas: Number((await one(`select count(*) n from stock_moves where document_type <> 'sale'`)).n) };
  for (const t of TABLAS) r[t] = Number((await one(`select count(*) n from ${t}`)).n);
  return r;
};
const todo = (r) => Object.values(r).every((n) => n > 0);
const nada = (r) => Object.values(r).every((n) => n === 0);
const poner = async (quien, permiso, modo) => { await as(U.owner); await q(`select public.set_member_permission_mode($1,$2,$3,$4)`, [E, quien, permiso, modo]); };

console.log('Al correrlo, nadie pierde nada');
for (const n of ['owner', 'ger', 'caj', 'bod', 'ven', 'con', 'reg']) { const r = await ver(U[n]); ok(`${n}: ve existencias y movimientos`, todo(r), j(r)); }
{ const r = await ver(U.ajeno); ok('de otra empresa: no ve nada', nada(r), j(r)); }
await as(null); { const n = Number((await one(`select count(*) n from public.roles r where not exists (select 1 from role_permissions x where x.role_code = r.code and x.permission_code = 'inventario.ver')`)).n); ok('todos los puestos traen el permiso', n === 0, n); }

console.log('Quitado al cajero');
await poner(U.caj, 'inventario.ver', 'quitado');
{ const r = await ver(U.caj); ok('no ve existencias ni movimientos', nada(r), j(r)); }
{ const r = await ver(U.ven); ok('el vendedor las sigue viendo', todo(r), j(r)); }
await as(U.caj);
const turno = (await one(`select public.open_cash_session($1,$2,$3) id`, [E, caja, j({ 100: 1 })])).id;
const busca = (await one(`select public.pos_search($1,$2,'agua') r`, [E, caja])).r;
ok('el punto de venta encuentra el producto', j(busca).includes(u), j(busca));
const venta = (await one(`select public.confirm_sale($1,$2,$3) id`, [E, k(), j({ cash_session_id: turno, expected_total: 30, lines: [{ presentation_id: u, variant_id: v, quantity: 3, unit_price: 10 }], payments: [{ method: 'efectivo', amount: 30 }] })])).id;
ok('vende', !!venta);
ok('el ticket lee de dónde salió', (await q(`select from_location_id l from stock_moves where document_type='sale' and document_id=$1`, [venta])).some((x) => x.l === tienda));
await falla('no puede trasladar', `select public.confirm_inventory_document($1,$2,$3)`, [E, k(), j({ kind: 'traslado', location_id: tienda, to_location_id: bodega, reason: 'x', lines: [{ variant_id: v, quantity: 1 }] })], 'SIN_PERMISO');
await as(U.owner);
ok('la venta descontó', Number((await one(`select sum(quantity) n from stock_levels where variant_id=$1 and location_id=$2`, [v, tienda])).n) === 92);

console.log('Quien trabaja con existencias las sigue viendo');
await poner(U.bod, 'inventario.ver', 'quitado');
{ const r = await ver(U.bod); ok('el bodeguero, porque recibe', todo(r), j(r)); }
await poner(U.caj, 'inventario.trasladar', 'permitido');
{ const r = await ver(U.caj); ok('el cajero, si puede trasladar', todo(r), j(r)); }
await poner(U.caj, 'inventario.trasladar', 'rol'); await poner(U.caj, 'inventario.ver', 'rol');
{ const r = await ver(U.caj); ok('de vuelta a su puesto, las ve', todo(r), j(r)); }

console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
