// =====================================================================
// run.mjs — pruebas del esquema ERP
// PROPÓSITO: Aplicar supabase/erp/01-13 en un Postgres en memoria
//            (PGlite) y correr las pruebas de ruptura del estudio.
// POR QUÉ EXISTE: Probar las reglas duras de la base sin tocar Supabase.
// DEPENDE DE: @electric-sql/pglite instalado en la carpeta desde la que
//            se corre (NO es dependencia del proyecto). Ver README.md.
// USADO EN:   node <repo>/supabase/erp/tests/run.mjs <repo>/supabase/erp
// =====================================================================
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// PGlite se busca en la carpeta actual, no junto a este archivo.
const { PGlite } = await import(pathToFileURL(
  path.join(process.cwd(), 'node_modules', '@electric-sql', 'pglite', 'dist', 'index.js')).href);

const dir = process.argv[2];
const db = new PGlite();
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => {
  if (cond) { pass++; console.log('  ✓', name); } else { fail++; console.log('  ✗', name, extra); }
};
const q = async (sql, params) => (await db.query(sql, params)).rows;
const one = async (sql, params) => (await q(sql, params))[0];
const as = async (uid) => {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); ${uid ? 'set role authenticated;' : ''}`);
};
const expectErr = async (name, sql, code, params) => {
  try { await db.query(sql, params); ok(name, false, '(no falló)'); }
  catch (e) { ok(name, e.message.includes(code), `→ ${e.message}`); }
};

// ---- stubs de Supabase
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
  grant usage on schema public to authenticated;
`);

const files = fs.readdirSync(dir).filter(f => /^(0[1-9]|1[0-9])_.*\.sql$/.test(f)).sort();
for (const f of files) {
  try { await db.exec(fs.readFileSync(path.join(dir, f), 'utf8')); console.log('cargado', f); }
  catch (e) { console.log('ERROR en', f, e.message); process.exit(1); }
}

const U = { owner: '00000000-0000-0000-0000-0000000000a0', ger: '00000000-0000-0000-0000-0000000000a1',
            ven: '00000000-0000-0000-0000-0000000000a2', ext: '00000000-0000-0000-0000-0000000000a3' };
await as(null);
for (const [n, id] of Object.entries(U)) await q(`insert into auth.users (id, email) values ($1, $2)`, [id, `${n}@evi.test`]);

console.log('\n== Arranque');
await as(U.ger);
await expectErr('la app no puede asignarse Dueño', `select app.set_owner('ger@evi.test')`, 'permission denied');
await as(null);
await q(`select app.set_owner('owner@evi.test')`);
await expectErr('segundo dueño bloqueado', `select app.set_owner('ger@evi.test')`, 'YA_HAY_DUENO');
await as(U.ger);
await expectErr('no dueño no crea empresas', `select public.create_company('X','X','1','otro')`, 'SOLO_DUENO');
await as(U.owner);
const E1 = (await one(`select public.create_company('ABA','Abarrotería','1234567','abarroteria') id`)).id;
const E2 = (await one(`select public.create_company('GRA','Granos','7654321','granos') id`)).id;
await as(null);
await q(`update companies set vat_regime='general' where id=$1`, [E1]);
await as(U.owner);
await q(`select public.set_member($1,$2,'gerente',true)`, [E1, U.ger]);
await q(`select public.set_member($1,$2,'vendedor',true)`, [E1, U.ven]);

console.log('\n== Catálogo (como Gerente)');
await as(U.ger);
const prod = (await one(`insert into products (company_id,kind,name,base_unit) values ($1,'presentacion','Frutal','unidad') returning id`, [E1])).id;
const vM = (await one(`insert into product_variants (company_id,product_id,sku,name,attributes) values ($1,$2,'FRU-MAN','Frutal manzana','{"sabor":"manzana"}') returning id`, [E1, prod])).id;
const vU = (await one(`insert into product_variants (company_id,product_id,sku,name,attributes) values ($1,$2,'FRU-UVA','Frutal uva','{"sabor":"uva"}') returning id`, [E1, prod])).id;
const pUn = (await one(`insert into presentations (company_id,product_id,name,factor) values ($1,$2,'Unidad',1) returning id`, [E1, prod])).id;
const pCaja = (await one(`insert into presentations (company_id,product_id,name,factor,is_assorted) values ($1,$2,'Caja 24',24,true) returning id`, [E1, prod])).id;
const pl = (await one(`select id from price_lists where company_id=$1`, [E1])).id;
await q(`insert into prices (company_id,price_list_id,presentation_id,price) values ($1,$2,$3,3.00),($1,$2,$4,60.00)`, [E1, pl, pUn, pCaja]);
const leche = (await one(`insert into products (company_id,kind,name,base_unit,controls_expiry) values ($1,'presentacion','Leche','unidad',true) returning id`, [E1])).id;
const vL = (await one(`insert into product_variants (company_id,product_id,sku,name) values ($1,$2,'LECHE','Leche 1L') returning id`, [E1, leche])).id;
const pL = (await one(`insert into presentations (company_id,product_id,name,factor) values ($1,$2,'Unidad',1) returning id`, [E1, leche])).id;
await q(`insert into prices (company_id,price_list_id,presentation_id,price) values ($1,$2,$3,12.00)`, [E1, pl, pL]);
const sup = (await one(`insert into suppliers (company_id,nit,name) values ($1,'111111','Distribuidora') returning id`, [E1])).id;
await expectErr('factor de presentación no se puede cambiar', `update presentations set factor=8 where id=$1`, 'permission denied', [pUn]);
await expectErr('código de barras duplicado vigente (P03)',
  `insert into barcodes (company_id,code,presentation_id,variant_id) values ($1,'7401234567890',$2,$3),($1,'7401234567890',$4,$5)`,
  'duplicate', [E1, pUn, vM, pUn, vU]);
await expectErr('UPC sin normalizar rechazado (BC06)',
  `insert into barcodes (company_id,code,presentation_id) values ($1,'401234567890',$2)`, 'barcodes_normalized', [E1, pUn]);

console.log('\n== Compras');
const tienda = (await one(`select id from locations where company_id=$1 and code='TIENDA'`, [E1])).id;
const k = () => crypto.randomUUID();
const rec = (lines) => JSON.stringify({ supplier_id: sup, location_id: tienda, lines });
await q(`select public.confirm_purchase_receipt($1,$2,$3)`, [E1, k(), rec([
  { presentation_id: pUn, variant_id: vM, quantity: 48, unit_cost: 2.00 },
  { presentation_id: pUn, variant_id: vU, quantity: 24, unit_cost: 2.50 }])]);
ok('existencia manzana 48', (await one(`select quantity from stock_levels where variant_id=$1 and location_id=$2`, [vM, tienda])).quantity == 48);
await expectErr('leche sin lote (LQ06)', `select public.confirm_purchase_receipt($1,$2,$3)`, 'LOTE_REQUERIDO',
  [E1, k(), rec([{ presentation_id: pL, variant_id: vL, quantity: 5, unit_cost: 8 }])]);
await expectErr('recibir lote vencido', `select public.confirm_purchase_receipt($1,$2,$3)`, 'LOTE_VENCIDO',
  [E1, k(), rec([{ presentation_id: pL, variant_id: vL, quantity: 5, unit_cost: 8, lot_code: 'L0', expiry_date: '2020-01-01' }])]);
const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const recL = (await one(`select public.confirm_purchase_receipt($1,$2,$3) id`, [E1, k(), rec([
  { presentation_id: pL, variant_id: vL, quantity: 5, unit_cost: 8, lot_code: 'LA', expiry_date: d(30) },
  { presentation_id: pL, variant_id: vL, quantity: 5, unit_cost: 8, lot_code: 'LB', expiry_date: d(5) }])])).id;
const inv = (series, num, receipts) => JSON.stringify({ supplier_id: sup, fel_series: series, fel_number: num,
  invoice_date: d(0), receipt_ids: receipts, subtotal: 80, discount: 0, vat: 9.6, total: 89.6 });
await q(`select public.confirm_supplier_invoice($1,$2,$3)`, [E1, k(), inv('A', '100', [recL])]);
await expectErr('factura de proveedor duplicada (C08)', `select public.confirm_supplier_invoice($1,$2,$3)`, 'RECEPCION_YA_FACTURADA', [E1, k(), inv('A', '100', [recL])]);
const recX = (await one(`select public.confirm_purchase_receipt($1,$2,$3) id`, [E1, k(), rec([{ presentation_id: pUn, variant_id: vM, quantity: 1, unit_cost: 2 }])])).id;
await expectErr('misma serie y número otra vez', `select public.confirm_supplier_invoice($1,$2,$3)`, 'FACTURA_DUPLICADA', [E1, k(), inv('a', '100', [recX])]);

console.log('\n== Caja y ventas (como Vendedor)');
const reg = (await one(`select id from cash_registers where company_id=$1`, [E1])).id;
await as(U.ven);
const ses = (await one(`select public.open_cash_session($1,$2,'{"100":1}') id`, [E1, reg])).id;
await expectErr('segunda caja abierta (A01)', `select public.open_cash_session($1,$2,'{"100":1}')`, 'CAJA_YA_ABIERTA', [E1, reg]);
const sale = (lines, extra = {}) => JSON.stringify({ cash_session_id: ses, lines, ...extra });
const bodega = (await one(`select id from locations where company_id=$1 and code='BODEGA'`, [E1])).id;
await expectErr('no se vende desde bodega (no vendible)', `select public.confirm_sale($1,$2,$3)`, 'UBICACION_NO_VENDIBLE',
  [E1, k(), sale([{ presentation_id: pUn, variant_id: vM, quantity: 1, unit_price: 3 }], { location_id: bodega, payments: [{ method: 'efectivo', amount: 3 }] })]);
const key1 = k();
const p1 = sale([{ presentation_id: pUn, variant_id: vM, quantity: 2, unit_price: 3 }], { payments: [{ method: 'efectivo', amount: 6 }], expected_total: 6 });
const s1 = (await one(`select public.confirm_sale($1,$2,$3) id`, [E1, key1, p1])).id;
const s1row = await one(`select number,total,vat,cost_total,payment_status from sales where id=$1`, [s1]);
ok('venta V-000001 total 6, IVA 0.64, costo 4', s1row.number === 'V-000001' && s1row.total == 6 && s1row.vat == 0.64 && s1row.cost_total == 4, JSON.stringify(s1row));
ok('reintento devuelve la misma venta', (await one(`select public.confirm_sale($1,$2,$3) id`, [E1, key1, p1])).id === s1);
await expectErr('misma clave, otro contenido', `select public.confirm_sale($1,$2,$3)`, 'CLAVE_REUTILIZADA',
  [E1, key1, sale([{ presentation_id: pUn, variant_id: vM, quantity: 3, unit_price: 3 }], { payments: [{ method: 'efectivo', amount: 9 }] })]);
await expectErr('vender más de lo que hay (K01)', `select public.confirm_sale($1,$2,$3)`, 'EXISTENCIA_INSUFICIENTE',
  [E1, k(), sale([{ presentation_id: pUn, variant_id: vM, quantity: 1000, unit_price: 3 }], { payments: [{ method: 'efectivo', amount: 3000 }] })]);
await expectErr('total de pantalla distinto', `select public.confirm_sale($1,$2,$3)`, 'TOTAL_NO_COINCIDE',
  [E1, k(), sale([{ presentation_id: pUn, variant_id: vM, quantity: 1, unit_price: 3 }], { payments: [{ method: 'efectivo', amount: 3 }], expected_total: 2.5 })]);
await expectErr('pago incompleto', `select public.confirm_sale($1,$2,$3)`, 'PAGO_INCOMPLETO',
  [E1, k(), sale([{ presentation_id: pUn, variant_id: vM, quantity: 1, unit_price: 3 }], { payments: [{ method: 'efectivo', amount: 1 }] })]);
await expectErr('crédito a consumidor final (D01)', `select public.confirm_sale($1,$2,$3)`, 'CREDITO_SIN_CLIENTE',
  [E1, k(), sale([{ presentation_id: pUn, variant_id: vM, quantity: 1, unit_price: 3 }], { is_credit: true })]);

console.log('\n== Caja surtida');
const comps = [{ variant_id: vM, base_qty: 12 }, { variant_id: vU, base_qty: 12 }];
await q(`select public.confirm_sale($1,$2,$3)`, [E1, k(), sale([{ presentation_id: pCaja, quantity: 1, unit_price: 60, components: comps }], { payments: [{ method: 'efectivo', amount: 60 }] })]);
ok('caja surtida descontó 12 y 12', (await one(`select quantity from stock_levels where variant_id=$1 and location_id=$2`, [vU, tienda])).quantity == 12);
await expectErr('caja surtida incompleta (V01)', `select public.confirm_sale($1,$2,$3)`, 'CAJA_SURTIDA_INCOMPLETA',
  [E1, k(), sale([{ presentation_id: pCaja, quantity: 1, unit_price: 60, components: [{ variant_id: vM, base_qty: 10 }] }], { payments: [{ method: 'efectivo', amount: 60 }] })]);

console.log('\n== Vencimientos');
await q(`select public.confirm_sale($1,$2,$3)`, [E1, k(), sale([{ presentation_id: pL, variant_id: vL, quantity: 2, unit_price: 12 }], { payments: [{ method: 'efectivo', amount: 24 }] })]);
const lb = await one(`select sl.quantity from stock_levels sl join lots l on l.id=sl.lot_id where l.code='LB' and sl.location_id=$1`, [tienda]);
ok('sale primero el lote que vence antes (FA02)', lb.quantity == 3, JSON.stringify(lb));
await as(U.ger);
await q(`update lots set blocked=true, blocked_reason='alerta MSPAS' where code='LB'`);
await as(U.ven);
const lotB = (await one(`select id from lots where code='LB'`)).id;
await expectErr('lote bloqueado no se vende (FA07)', `select public.confirm_sale($1,$2,$3)`, 'LOTE_BLOQUEADO',
  [E1, k(), sale([{ presentation_id: pL, variant_id: vL, lot_id: lotB, quantity: 1, unit_price: 12 }], { payments: [{ method: 'efectivo', amount: 12 }] })]);

console.log('\n== Descuentos y autorizaciones');
const keyD = k();
const pD = JSON.parse(sale([{ presentation_id: pUn, variant_id: vM, quantity: 10, unit_price: 2.8 }], { payments: [{ method: 'efectivo', amount: 28 }] }));
await expectErr('descuento 6.7 % sobre el límite del vendedor', `select public.confirm_sale($1,$2,$3)`, 'REQUIERE_AUTORIZACION', [E1, keyD, JSON.stringify(pD)]);
const ap = (await one(`select public.request_approval($1,'descuento','sale',$2,$3,null,6.67,'cliente frecuente') id`, [E1, keyD, JSON.stringify(pD)])).id;
await expectErr('vendedor no decide autorizaciones', `select public.decide_approval($1,true)`, 'SIN_PERMISO', [ap]);
await as(U.ger);
const apG = (await one(`select public.request_approval($1,'merma','inventory',$2,'{}',50) id`, [E1, k()])).id;
await expectErr('quien pide no aprueba (Gerente)', `select public.decide_approval($1,true)`, 'NO_PUEDE_AUTORIZARSE', [apG]);
await expectErr('Gerente fuera de su límite (5 %)', `select public.decide_approval($1,true)`, 'FUERA_DE_TU_LIMITE', [ap]);
await as(U.owner);
await q(`select public.decide_approval($1,true,'ok')`, [ap]);
await as(U.ven);
await expectErr('aprobación usada en otro intento', `select public.confirm_sale($1,$2,$3)`, 'AUTORIZACION_INVALIDA',
  [E1, k(), JSON.stringify({ ...pD, approvals: { descuento: ap } })]);
await expectErr('documento cambiado tras aprobar', `select public.confirm_sale($1,$2,$3)`, 'AUTORIZACION_NO_COINCIDE',
  [E1, keyD, JSON.stringify({ ...pD, lines: [{ ...pD.lines[0], unit_price: 2.5 }], payments: [{ method: 'efectivo', amount: 25 }], approvals: { descuento: ap } })]);
const sD = (await one(`select public.confirm_sale($1,$2,$3) id`, [E1, keyD, JSON.stringify({ ...pD, approvals: { descuento: ap } })])).id;
ok('venta con descuento aprobado', !!sD);
await as(U.owner);
await expectErr('bajo costo bloqueado aun para el Dueño sin autorización (LQ04)', `select public.confirm_sale($1,$2,$3)`, 'REQUIERE_AUTORIZACION: bajo_costo',
  [E1, k(), sale([{ presentation_id: pUn, variant_id: vU, quantity: 1, unit_price: 2.45 }], { payments: [{ method: 'efectivo', amount: 2.45 }] })]);
await as(U.ven);

console.log('\n== Seguridad');
const lotA = (await one(`select id from lots where code='LA'`)).id;
await expectErr('lote de otra variante rechazado', `select public.confirm_sale($1,$2,$3)`, 'LOTE_INVALIDO',
  [E1, k(), sale([{ presentation_id: pUn, variant_id: vM, lot_id: lotA, quantity: 1, unit_price: 3 }], { payments: [{ method: 'efectivo', amount: 3 }] })]);
await expectErr('vendedor no anula', `select public.void_sale($1,$2,'error')`, 'SIN_PERMISO', [E1, s1]);
await expectErr('nadie borra ventas', `delete from sales where id=$1`, 'permission denied', [s1]);
await expectErr('nadie edita ventas', `update sales set total=1 where id=$1`, 'permission denied', [s1]);
await expectErr('nadie escribe existencias', `update stock_levels set quantity=999`, 'permission denied');
await expectErr('nadie escribe asientos', `insert into ledger_entries (company_id,description,document_type,document_id) values ($1,'x','x',$1)`, 'permission denied', [E1]);
await expectErr('nadie llama funciones internas', `select app.post_stock_move($1,$2,null,$3,$3,1,0,'x',$1)`, 'permission denied', [E1, vM, tienda]);
await expectErr('nadie se hace dueño editando su perfil', `update user_profiles set is_owner=true where id=$1`, 'permission denied', [U.ven]);
await as(U.ext);
ok('extraño no ve ventas', (await q(`select * from sales`)).length === 0);
await expectErr('extraño no vende', `select public.confirm_sale($1,$2,$3)`, 'SIN_PERMISO', [E1, k(), p1]);
await as(U.ger);
ok('gerente de E1 no ve E2', (await q(`select * from locations where company_id=$1`, [E2])).length === 0);
await expectErr('precio bajo costo sin aprobación', `insert into prices (company_id,price_list_id,presentation_id,price,min_qty) values ($1,$2,$3,1.00,50)`, 'row-level security', [E1, pl, pUn]);

await expectErr('documento de inventario vacío', `select public.confirm_inventory_document($1,$2,$3)`, 'DOCUMENTO_VACIO',
  [E1, k(), JSON.stringify({ kind: 'merma', location_id: tienda, reason: 'x', lines: [] })]);
await q(`select public.confirm_inventory_document($1,$2,$3)`, [E1, k(), JSON.stringify({ kind: 'merma', location_id: tienda, reason: 'golpeado', lines: [{ variant_id: vM, quantity: 1 }] })]);
ok('merma dentro del límite del Gerente', true);

console.log('\n== Anulación y cierre');
const before = (await one(`select quantity from stock_levels where variant_id=$1 and location_id=$2`, [vM, tienda])).quantity;
await q(`select public.void_sale($1,$2,'cliente se arrepintió')`, [E1, s1]);
const after = (await one(`select quantity from stock_levels where variant_id=$1 and location_id=$2`, [vM, tienda])).quantity;
ok('anular devuelve existencia', after - before == 2, `${before} → ${after}`);
await expectErr('no se anula dos veces', `select public.void_sale($1,$2,'otra vez')`, 'VENTA_NO_ANULABLE', [E1, s1]);
await as(U.ven);
const cl = await one(`select public.close_cash_session($1,$2,'{"100":2,"5":3,"1":2}') r`, [E1, ses]);
console.log('   cierre:', JSON.stringify(cl.r));
await expectErr('quien cerró no cuadra', `select public.review_cash_session($1,$2)`, 'SIN_PERMISO', [E1, ses]);
await as(U.ger);
let reviewed = true;
try { await q(`select public.review_cash_session($1,$2)`, [E1, ses]); } catch (e) { reviewed = e.message; }
ok('gerente cuadra la caja', reviewed === true, String(reviewed));

console.log('\n== Libro');
await as(null);
const bal = await q(`select company_id, sum(debit) d, sum(credit) c from ledger_lines group by company_id`);
ok('el libro cuadra por empresa', bal.every(r => Number(r.d) === Number(r.c)), JSON.stringify(bal));
const invVal = await one(`select (select coalesce(sum(debit-credit),0) from ledger_lines l join ledger_accounts a on a.id=l.account_id where a.system_key='inventario' and l.company_id=$1) libro,
  (select coalesce(sum(qty_remaining*unit_cost),0) from cost_layers where company_id=$1) capas`, [E1]);
ok('inventario del libro = capas de costo', Number(invVal.libro) === Number(invVal.capas), JSON.stringify(invVal));
ok('cierre esperado 212 (100+6+60+24+28−6 anulada)', cl.r.esperado == 212 && cl.r.diferencia == 5, JSON.stringify(cl.r));
const nums = await q(`select number from sales where company_id=$1 and number is not null order by number`, [E1]);
ok('numeración sin huecos', nums.every((r, i) => r.number === `V-${String(i + 1).padStart(6, '0')}`), JSON.stringify(nums));
await expectErr('asiento descuadrado bloqueado', `do $$ declare e uuid; begin
  insert into ledger_entries (company_id,description,document_type,document_id) values ('${E1}','x','x','${E1}') returning id into e;
  insert into ledger_lines (entry_id,company_id,account_id,debit) values (e,'${E1}',(select id from ledger_accounts where company_id='${E1}' and system_key='caja'),10);
end $$`, 'ASIENTO_DESCUADRADO');

console.log('\n== Periodo cerrado');
await as(U.owner);
const now = new Date();
await q(`select public.close_period($1,$2::smallint,$3::smallint)`, [E1, now.getFullYear(), now.getMonth() + 1]);
await expectErr('mes cerrado no acepta documentos', `select public.confirm_purchase_receipt($1,$2,$3)`, 'PERIODO_CERRADO',
  [E1, k(), rec([{ presentation_id: pUn, variant_id: vM, quantity: 1, unit_cost: 2 }])]);

console.log(`\n${pass} pasaron, ${fail} fallaron`);
process.exit(fail ? 1 : 0);
