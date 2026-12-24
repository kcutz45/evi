// =====================================================================
// panel.mjs — pruebas del Panel nuevo (46_panel_v2.sql)
// PROPÓSITO: Cargar supabase/erp/01-46 en PGlite y probar today_panel
//            (dinero, recibido hoy, deudas, permisos por rol) y
//            save_panel_preferences (validación y que cada quien vea
//            solo la suya).
// POR QUÉ EXISTE: run.mjs solo carga 01-18; el Panel lee tablas de
//            muchas fases y hay que probarlo con todas cargadas.
// DEPENDE DE: @electric-sql/pglite en la carpeta desde la que se corre
//            (ver README.md, «Pruebas»).
// USADO EN:   node <repo>/supabase/erp/tests/panel.mjs <repo>/supabase/erp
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
await q(`select public.create_money_account($1, '{"name":"Banco Industrial","kind":"banco","opening_balance":1500}')`, [E]);
await q(`select public.create_money_account($1, '{"name":"Caja chica","kind":"efectivo","opening_balance":250.5}')`, [E]);
// Datos directos (superusuario): proveedor general y pequeño, producto, recepción de hoy, factura por pagar.
await as(null);
const sG = (await one(`insert into suppliers (company_id,nit,name) values ($1,'CF','Señorial') returning id`, [E])).id;
const sP = (await one(`insert into suppliers (company_id,nit,name,tax_regime) values ($1,'CF','Don Beto','pequeno') returning id`, [E])).id;
const loc = (await one(`select id from locations where company_id=$1 limit 1`, [E])).id;
const prod = (await one(`insert into products (company_id,kind,name,base_unit) values ($1,'presentacion','Coca','unidad') returning id`, [E])).id;
const v = (await one(`insert into product_variants (company_id,product_id,sku,name) values ($1,$2,'C1','Coca') returning id`, [E, prod])).id;
const pr = (await one(`insert into presentations (company_id,product_id,name,factor) values ($1,$2,'Unidad',1) returning id`, [E, prod])).id;
const rec = async (sup, num, qty, cost, fecha = 'app.gt_today()') => {
  const r = (await one(`insert into purchase_receipts (company_id,supplier_id,location_id,number,status,business_date,created_by) values ($1,$2,$3,$4,'confirmada',${fecha},$5) returning id`, [E, sup, loc, num, U.owner])).id;
  await q(`insert into purchase_receipt_lines (receipt_id,presentation_id,variant_id,quantity,factor,unit_cost) values ($1,$2,$3,$4,1,$5)`, [r, pr, v, qty, cost]);
};
await rec(sG, 'R-1', 10, 100);          // 1000 + IVA = 1120
await rec(sP, 'R-2', 5, 20);            // 100 sin IVA
await rec(sG, 'R-3', 1, 999, `app.gt_today() - 1`); // ayer: no cuenta
await q(`insert into supplier_invoices (company_id,supplier_id,fel_series,fel_number,invoice_date,due_date,status,total,amount_paid,created_by) values ($1,$2,'A','1',app.gt_today(),app.gt_today()+30,'confirmada',500,120,$3)`, [E, sG, U.owner]);

console.log('\n== Dueño');
await as(U.owner);
const p = (await one(`select public.today_panel($1) p`, [E])).p;
ok('dinero total 1750.50', Number(p.dinero?.total) === 1750.5, JSON.stringify(p.dinero));
ok('cuentas ordenadas por saldo, la mayor primero', p.dinero?.cuentas?.[0]?.nombre === 'Banco Industrial', JSON.stringify(p.dinero?.cuentas));
ok('sin turno abierto → caja_abierta null', p.dinero?.caja_abierta === null);
ok('recibido hoy 1220 (IVA solo al general)', Number(p.recibido?.total) === 1220, JSON.stringify(p.recibido));
ok('recibido: 2 entregas, mayor primero', p.recibido?.cantidad === 2 && p.recibido.entregas[0].numero === 'R-1');
ok('deuda_total 380', Number(p.tareas?.deuda_total) === 380, JSON.stringify(p.tareas));
ok('fiado_total 0', Number(p.tareas?.fiado_total) === 0);
ok('sin preferencia → null', p.preferencia === null);
ok('sigue mandando ventas (43)', p.ventas !== null && 'hoy' in p.ventas);

console.log('\n== Bodega y cajero (permisos)');
await as(U.bod);
const b = (await one(`select public.today_panel($1) p`, [E])).p;
ok('bodega: ve recibido', b.recibido !== null);
ok('bodega: no ve dinero', b.dinero === null);
ok('bodega: no ve deuda_total', !('deuda_total' in b.tareas));
await as(U.caj);
const c = (await one(`select public.today_panel($1) p`, [E])).p;
ok('cajero: no ve dinero', c.dinero === null);
ok('cajero: no ve recibido', c.recibido === null);
await as(U.ext);
await err('ajeno: no entra', `select public.today_panel($1)`, 'SIN_PERMISO', [E]);

console.log('\n== Preferencia');
await as(U.bod);
await q(`select public.save_panel_preferences($1, '{"orden":["recibido","hoy"],"ocultos":["dinero"]}')`, [E]);
const b2 = (await one(`select public.today_panel($1) p`, [E])).p;
ok('se guarda y vuelve', JSON.stringify(b2.preferencia) === '{"orden": ["recibido", "hoy"], "ocultos": ["dinero"]}' || b2.preferencia?.orden?.[0] === 'recibido', JSON.stringify(b2.preferencia));
await q(`select public.save_panel_preferences($1, '{"orden":["hoy"],"ocultos":[]}')`, [E]);
ok('se actualiza (una fila)', (await one(`select count(*)::int n from panel_preferences where company_id=$1`, [E])).n === 1);
await err('clave desconocida', `select public.save_panel_preferences($1, '{"orden":["mapa"],"ocultos":[]}')`, 'PANEL_PREFERENCIA_INVALIDA', [E]);
await err('clave repetida', `select public.save_panel_preferences($1, '{"orden":["hoy","hoy"],"ocultos":[]}')`, 'PANEL_PREFERENCIA_INVALIDA', [E]);
await err('forma mala', `select public.save_panel_preferences($1, '["hoy"]')`, 'PANEL_PREFERENCIA_INVALIDA', [E]);
await err('no escribe directo', `insert into panel_preferences (company_id,user_id,layout) values ($1,$2,'{}')`, 'permission denied', [E, U.bod]);
await as(U.owner);
ok('el dueño no ve la preferencia de otro', (await q(`select * from panel_preferences`)).length === 0);
const p2 = (await one(`select public.today_panel($1) p`, [E])).p;
ok('dueño sigue sin preferencia propia', p2.preferencia === null);
await as(U.ext);
await err('ajeno no guarda', `select public.save_panel_preferences($1, '{"orden":[],"ocultos":[]}')`, 'SIN_PERMISO', [E]);
await err('app.panel_money cerrada', `select app.panel_money($1)`, 'permission denied', [E]);

console.log('\n== Turno abierto');
await as(null);
let reg = (await one(`select id from cash_registers where company_id=$1 limit 1`, [E]))?.id;
if (!reg) {
  const cta = (await one(`select id from money_accounts where company_id=$1 and kind='efectivo' limit 1`, [E])).id;
  reg = (await one(`insert into cash_registers (company_id,name,money_account_id) values ($1,'Caja 1',$2) returning id`, [E, cta])).id;
}
await as(U.owner);
await q(`select public.open_cash_session($1,$2,'{"100":3}')`, [E, reg]);
const t = (await one(`select public.today_panel($1) p`, [E])).p;
ok('caja abierta con su esperado (fondo 300)', t.dinero?.caja_abierta && Number(t.dinero.caja_abierta.esperado) === 300, JSON.stringify(t.dinero?.caja_abierta));
console.log(`\n${pass} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
