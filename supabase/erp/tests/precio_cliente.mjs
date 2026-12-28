// =====================================================================
// precio_cliente.mjs — lista de precios por cliente y escala por producto
// PROPÓSITO: Probar 54_precio_por_cliente.sql: quién asigna la lista, que
//            la venta cobre la del cliente y que blísteres + unidades
//            sueltas cuenten juntas para la escala.
// POR QUÉ EXISTE: Prueba con cliente del 27-dic-2026.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta actual.
// USADO EN:   node <repo>/supabase/erp/tests/precio_cliente.mjs <repo>/supabase/erp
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
// Se puede volver a correr, y con él los que rehacen confirm_sale.
for (const f of ['54_precio_por_cliente.sql', '57_unidades_sueltas.sql']) await correr(f);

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

const publico = (await one(`select id from price_lists where company_id=$1 and is_default`, [E])).id;
const ajena = (await one(`select id from price_lists where company_id=$1 and is_default`, [E2])).id;
const mayor = (await one(`insert into price_lists (company_id,name) values ($1,'Mayorista 54') returning id`, [E])).id;
const prod = (await one(`insert into products (company_id,kind,name,base_unit) values ($1,'presentacion','Diclofenaco','unidad') returning id`, [E])).id;
const v = (await one(`insert into product_variants (company_id,product_id,sku,name) values ($1,$2,'DIC','Diclofenaco') returning id`, [E, prod])).id;
const pres = async (n, f) => (await one(`insert into presentations (company_id,product_id,name,factor) values ($1,$2,$3,$4) returning id`, [E, prod, n, f])).id;
const pU = await pres('Unidad', 1), pB = await pres('Blíster', 10);
const precio = (l, p, m, desde = 1) => q(`insert into prices (company_id,price_list_id,presentation_id,price,min_qty) values ($1,$2,$3,$4,$5)`, [E, l, p, m, desde]);
await precio(publico, pU, 2); await precio(publico, pU, 1.5, 30); await precio(publico, pB, 15); await precio(mayor, pU, 1);
const sup = (await one(`insert into suppliers (company_id,nit,name) values ($1,'111111','Dist') returning id`, [E])).id;
const tienda = (await one(`select id from locations where company_id=$1 and code='TIENDA'`, [E])).id;
const k = () => crypto.randomUUID();
await q(`select public.confirm_purchase_receipt($1,$2,$3)`, [E, k(), JSON.stringify({ supplier_id: sup, location_id: tienda, lines: [{ presentation_id: pU, variant_id: v, quantity: 500, unit_cost: 0.5 }] })]);

console.log('\n== Lista del cliente');
const guardar = (c, extra) => one(`select public.save_customer($1,$2,$3) id`, [E, c, JSON.stringify({ nombre: 'Juan', ...extra })]);
const lista = async (c) => (await one(`select price_list_id l from customers where id=$1`, [c])).l;
const juan = (await guardar(null, { lista_precio: mayor })).id;
ok('el Dueño crea un cliente Mayorista', (await lista(juan)) === mayor);
await falla('no acepta la lista de otra empresa', `select public.save_customer($1,$2,$3)`, [E, juan, JSON.stringify({ nombre: 'Juan', lista_precio: ajena })], 'LISTA_INVALIDA');
await guardar(juan, { lista_precio: publico });
ok('la principal se guarda como «sin lista»', (await lista(juan)) === null);
await guardar(juan, { lista_precio: mayor });
await as(U.ven);
await guardar(juan, { telefono: '55' });
ok('el vendedor completa datos sin tocar la lista', (await lista(juan)) === mayor);
await falla('el vendedor no cambia la lista', `select public.save_customer($1,$2,$3)`, [E, juan, JSON.stringify({ nombre: 'Juan', lista_precio: null })], 'SIN_PERMISO');
await falla('ni escribiendo directo en la tabla', `update customers set price_list_id=null where id=$1`, [juan], 'SIN_PERMISO');
const pedro = (await guardar(null, { nombre: 'Pedro' })).id;

console.log('\n== Venta');
const reg = (await one(`select id from cash_registers where company_id=$1`, [E])).id;
const ses = (await one(`select public.open_cash_session($1,$2,'{"100":1}') id`, [E, reg])).id;
const vender = (cliente, lines, total, extra = {}) => [E, k(), JSON.stringify({ cash_session_id: ses, customer_id: cliente, expected_total: total,
  payments: [{ method: 'efectivo', amount: total }], lines: lines.map(([p, n, m]) => ({ presentation_id: p, variant_id: v, quantity: n, unit_price: m })), ...extra })];
const SQL = `select public.confirm_sale($1,$2,$3) id`;
const total = async (p) => one(SQL, p).then(async (r) => Number((await one(`select total from sales where id=$1`, [r.id])).total), (e) => e.message);
let t = await total(vender(pedro, [[pB, 3, 15], [pU, 5, 1.5]], 52.5));
ok('3 blísteres + 5 unidades = Q52.50', t === 52.5, t);
t = await total(vender(pedro, [[pU, 35, 1.5]], 52.5));
ok('35 sueltas = Q52.50', t === 52.5, t);
t = await total(vender(pedro, [[pB, 2, 15], [pU, 5, 2]], 40));
ok('25 en total no llega a la escala', t === 40, t);
t = await total(vender(juan, [[pU, 5, 1]], 5, { price_list_id: mayor }));
ok('al Mayorista se le cobra su precio', t === 5, t);
await falla('no se cobra Mayorista a quien no lo es', SQL, vender(pedro, [[pU, 5, 1]], 5, { price_list_id: mayor }), 'LISTA_NO_AUTORIZADA');
await falla('una pantalla sin la lista del cliente avisa', SQL, vender(juan, [[pU, 5, 2]], 10), 'LISTA_NO_AUTORIZADA');

console.log('\n== Productos del ticket con otra lista');
const deLista = async (l) => JSON.stringify((await one(`select public.pos_products($1,$2,$3) j`, [E, [prod], l])).j);
ok('cambia según la lista', (await deLista(null)) !== (await deLista(mayor)));
await as(U.ajeno);
await falla('otra persona no los lee', `select public.pos_products($1,$2)`, [E, [prod]], 'SIN_PERMISO');
console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
