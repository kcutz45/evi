-- =====================================================================
-- muestras/farmacia.sql — DATOS DE MUESTRA (no es una migración)
-- ---------------------------------------------------------------------
-- PROPÓSITO: Crear la empresa «Farmacia San Rafael (muestra)» con
--            26 productos con lote y vencimiento, 21 días de
--            compras, ventas, turnos de caja, fiado, facturas por pagar y
--            pedidos en ruta, para enseñar el sistema funcionando.
--
-- POR QUÉ EXISTE: Una pantalla vacía no vende. Todo se hace con las
--            mismas funciones que usa la app, así que inventario, costos,
--            caja y contabilidad cuadran. Nombres, precios y códigos son
--            inventados.
--
-- CÓMO: SQL Editor de Supabase → pegar todo → Run (tarda unos segundos).
--       No toca ninguna otra empresa. Correrlo dos veces no duplica:
--       avisa que ya existe. Es todo o nada.
--
-- OCULTARLA DESPUÉS: update public.companies set active = false where code = 'FARMA';
--
-- DEPENDE DE: 01 a 47 y que ya exista el dueño general.
-- PROBADO EN: tests/gerentes_muestras.mjs
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- Motor de la muestra (es el mismo en los dos archivos). Son funciones
-- temporales: desaparecen al terminar, no quedan en la base.
-- ---------------------------------------------------------------------
-- Le pone a un documento recién hecho la fecha en que «pasó». Solo toca
-- documentos de la empresa de muestra que se acaba de crear.
create or replace function pg_temp.fechar(p_empresa uuid, p_doc uuid, p_ts timestamptz) returns void language plpgsql as $f$
declare
  v_dia   date := (p_ts at time zone 'America/Guatemala')::date;
  v_atras int  := app.gt_today() - v_dia;
begin
  update public.sales set business_date = v_dia, created_at = p_ts, confirmed_at = p_ts, due_date = due_date - v_atras
   where id = p_doc and company_id = p_empresa;
  update public.payments set payment_date = v_dia, created_at = p_ts
   where company_id = p_empresa
     and (id = p_doc or id in (select payment_id from public.payment_allocations where sale_id = p_doc));
  update public.purchase_receipts set business_date = v_dia, created_at = p_ts, confirmed_at = p_ts
   where id = p_doc and company_id = p_empresa;
  update public.supplier_invoices set created_at = p_ts, confirmed_at = p_ts where id = p_doc and company_id = p_empresa;
  update public.ledger_entries set entry_date = v_dia, created_at = p_ts where document_id = p_doc and company_id = p_empresa;
  update public.stock_moves set business_date = v_dia, moved_at = p_ts where document_id = p_doc and company_id = p_empresa;
  update public.cost_layers c set created_at = p_ts from public.stock_moves m
   where m.id = c.source_move_id and m.document_id = p_doc and c.company_id = p_empresa;
  update public.audit_log set created_at = p_ts where entity_id = p_doc::text and company_id = p_empresa;
end $f$;

-- Un monto en billetes y monedas, como lo cuenta el cajero.
create or replace function pg_temp.billetes(p_monto numeric) returns jsonb language plpgsql as $f$
declare
  v_resto numeric := p_monto; v_n int; d text; r jsonb := '{}';
begin
  foreach d in array array['200','100','50','20','10','5','1','0.50','0.25','0.10','0.05','0.01'] loop
    v_n := floor(v_resto / d::numeric);
    if v_n > 0 then r := r || jsonb_build_object(d, v_n); v_resto := v_resto - v_n * d::numeric; end if;
  end loop;
  return r;
end $f$;

-- Recibir de un proveedor (cajas grandes), registrar su factura y, si toca, pagarla por transferencia.
create or replace function pg_temp.comprar(e uuid, p_sup uuid, p_banco uuid, p_ts timestamptz, p_lineas jsonb, p_pagar boolean, p_num text)
returns void language plpgsql as $f$
declare
  v_loc uuid := (select id from public.locations where company_id = e and code = 'TIENDA');
  v_rec uuid; v_fac uuid; v_pago uuid; v_sub numeric; v_iva numeric; v_sup public.suppliers%rowtype;
begin
  select * into v_sup from public.suppliers where id = p_sup;
  v_rec := public.confirm_purchase_receipt(e, gen_random_uuid(),
    jsonb_build_object('supplier_id', p_sup, 'location_id', v_loc, 'lines', p_lineas));
  perform pg_temp.fechar(e, v_rec, p_ts);
  select sum(round(quantity * unit_cost, 2)) into v_sub from public.purchase_receipt_lines where receipt_id = v_rec;
  v_iva := case when v_sup.tax_regime = 'general' then round(v_sub * 0.12, 2) else 0 end;
  v_fac := public.confirm_supplier_invoice(e, gen_random_uuid(), jsonb_build_object(
    'supplier_id', p_sup, 'fel_series', 'M', 'fel_number', p_num, 'receipt_ids', jsonb_build_array(v_rec),
    'invoice_date', (p_ts at time zone 'America/Guatemala')::date, 'subtotal', v_sub, 'discount', 0, 'vat', v_iva, 'total', v_sub + v_iva));
  perform pg_temp.fechar(e, v_fac, p_ts);
  if p_pagar then
    v_pago := public.pay_supplier(e, gen_random_uuid(), jsonb_build_object('supplier_id', p_sup, 'amount', (v_sub + v_iva)::text,
      'method', 'transferencia', 'reference', 'TR-' || p_num, 'money_account_id', p_banco));
    perform pg_temp.fechar(e, v_pago, p_ts + interval '1 hour');
  end if;
end $f$;

-- Una venta de 1 a 3 productos con existencia. p_cliente nulo = consumidor final.
create or replace function pg_temp.vender(e uuid, p_turno uuid, p_ts timestamptz, p_cliente uuid, p_banco uuid, p_como text)
returns void language plpgsql as $f$
declare
  v_loc uuid := (select id from public.locations where company_id = e and code = 'TIENDA');
  v_lineas jsonb := '[]'; v_total numeric := 0; v_qty int; v_precio numeric; v_id uuid; v_pago jsonb; r record;
begin
  for r in
    select p.id pres, v.id variante, p.factor
      from public.presentations p
      join public.products pr on pr.id = p.product_id and pr.sale_condition = 'libre'
      join public.product_variants v on v.product_id = pr.id
     where p.company_id = e
       -- Quedan siempre al menos 3 veces lo que se va a llevar.
       and (select coalesce(sum(s.quantity), 0) from public.stock_levels s where s.variant_id = v.id and s.location_id = v_loc) >= p.factor * 6
     -- Las cajas grandes salen poco; lo suelto, seguido.
     order by random() * (case when p.factor >= 24 then 5 when p.factor > 1 then 1.6 else 1 end)
     limit 1 + floor(random() * 3)::int
  loop
    v_qty := case when r.factor = 1 then 1 + floor(random() * 3)::int else 1 end;
    v_precio := app.list_price(e, null, r.pres, r.variante, v_qty);
    v_lineas := v_lineas || jsonb_build_array(jsonb_build_object('presentation_id', r.pres, 'variant_id', r.variante,
      'quantity', v_qty, 'unit_price', v_precio));
    v_total := v_total + round(v_precio * v_qty, 2);
  end loop;
  if v_lineas = '[]'::jsonb then return; end if;
  v_pago := case p_como
    when 'fiado' then '[]'::jsonb
    when 'transferencia' then jsonb_build_array(jsonb_build_object('method', 'transferencia', 'amount', v_total,
      'money_account_id', p_banco, 'reference', 'BOL-' || substr(gen_random_uuid()::text, 1, 8)))
    else jsonb_build_array(jsonb_build_object('method', 'efectivo', 'amount', v_total)) end;
  v_id := public.confirm_sale(e, gen_random_uuid(), jsonb_build_object('cash_session_id', p_turno, 'customer_id', p_cliente,
    'lines', v_lineas, 'payments', v_pago, 'is_credit', p_como = 'fiado'));
  perform pg_temp.fechar(e, v_id, p_ts);
end $f$;

create or replace function pg_temp.sembrar(p_codigo text, p_nombre text, p_rubro text, p_proveedores jsonb, p_productos jsonb, p_clientes jsonb)
returns void language plpgsql as $f$
declare
  c_dias constant int := 21;         -- días de historia
  v_dueno uuid; e uuid; v_banco uuid; v_caja uuid; v_turno uuid; v_hoy date := app.gt_today();
  v_sup uuid[] := '{}'; v_cli uuid[] := '{}'; v_cat uuid; v_prod uuid; x jsonb; k int; i int; n int; v_ts timestamptz;
  v_lineas jsonb; v_total numeric; v_abre timestamptz; v_ahora timestamptz := now();
begin
  select id into v_dueno from public.user_profiles where is_owner limit 1;
  if v_dueno is null then raise exception 'Primero tiene que haber un dueño general (app.set_owner).'; end if;
  if exists (select 1 from public.companies where code = p_codigo) then
    raise exception 'La empresa de muestra % ya existe: no se crea dos veces.', p_codigo;
  end if;
  -- Todo se hace a nombre del dueño general, como si lo hiciera desde la app.
  perform set_config('request.jwt.claim.sub', v_dueno::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_dueno, 'role', 'authenticated')::text, true);
  perform setseed(0.42);

  e := public.create_company(p_codigo, p_nombre, 'CF', p_rubro);
  v_banco := public.create_money_account(e, '{"name":"Banco de muestra","kind":"banco","last4":"0000","opening_balance":40000}');
  perform pg_temp.fechar(e, v_banco, ((v_hoy - c_dias) + time '07:00') at time zone 'America/Guatemala');
  select id into v_caja from public.cash_registers where company_id = e limit 1;

  for x in select value from jsonb_array_elements(p_proveedores) loop
    insert into public.suppliers (company_id, nit, name, phone, contact_name, credit_days, tax_regime, order_mode, order_days, delivery_lag)
    values (e, 'CF', x->>0, x->>1, x->>2, (x->>3)::int, x->>4, 'preventista', array[(x->>5)::smallint], 1)
    returning id into v_prod;
    v_sup := v_sup || v_prod;
  end loop;

  for x in select value from jsonb_array_elements(p_clientes) loop
    v_prod := public.save_customer(e, null, jsonb_build_object('nombre', x->>0, 'nit', x->>1, 'telefono', x->>2));
    perform public.set_customer_credit(e, v_prod, (x->>3)::numeric, (x->>4)::int, false);
    v_cli := v_cli || v_prod;
  end loop;

  -- [nombre, marca, categoría, tipo, unidad, proveedor, cajas que llegan, costo de la caja, días para vencer, [[presentación, factor, precio]…], datos de farmacia]
  i := 0;
  for x in select value from jsonb_array_elements(p_productos) loop
    i := i + 1;
    select id into v_cat from public.categories where company_id = e and name = x->>2;
    if v_cat is null then v_cat := public.save_category(e, jsonb_build_object('name', x->>2)); end if;
    v_prod := public.create_product(e, gen_random_uuid(), jsonb_build_object(
      'name', x->>0, 'brand', x->>1, 'category_id', v_cat, 'kind', x->>3, 'base_unit', x->>4,
      'sku', p_codigo || '-' || lpad(i::text, 3, '0'), 'controls_expiry', x->>8 is not null, 'pharma', coalesce(x->10, '{}'),
      'presentations', (select jsonb_agg(jsonb_build_object('name', p->>0, 'factor', p->1, 'price', p->2,
          -- Código inventado con prefijo 2 (uso interno de la tienda): no choca con uno de fábrica.
          'barcode', '2' || lpad(ascii(p_codigo)::text, 3, '0') || lpad(i::text, 5, '0') || lpad(o::text, 4, '0')) order by o)
        from jsonb_array_elements(x->9) with ordinality t(p, o))));
  end loop;

  -- Primera compra a cada proveedor (hace 21 días) y una segunda, más chica, hace 6: esa queda por pagar.
  for k in 1..2 loop
    for n in 1..cardinality(v_sup) loop
      select jsonb_agg(jsonb_build_object('presentation_id', g.id, 'variant_id', v.id,
               'quantity', case k when 1 then (t.p->>6)::numeric else greatest(1, floor((t.p->>6)::numeric / 4)) end,
               'unit_cost', (t.p->>7)::numeric)
             || case when t.p->>8 is null then '{}'::jsonb else jsonb_build_object(
                  'lot_code', 'L' || lpad(t.o::text, 3, '0') || k, 'expiry_date', v_hoy + (t.p->>8)::int + (k - 1) * 90) end)
        into v_lineas
        from jsonb_array_elements(p_productos) with ordinality t(p, o)
        join public.product_variants v on v.company_id = e and v.sku = p_codigo || '-' || lpad(t.o::text, 3, '0')
        join lateral (select id from public.presentations where product_id = v.product_id order by factor desc limit 1) g on true
       where (t.p->>5)::int = n and (k = 1 or t.o % 3 = 0);
      if v_lineas is not null then
        perform pg_temp.comprar(e, v_sup[n], v_banco,
          ((v_hoy - case k when 1 then c_dias else 6 end) + time '08:30' + n * interval '35 minutes') at time zone 'America/Guatemala',
          v_lineas, k = 1 and n > 1, lpad((k * 100 + n)::text, 6, '0'));
      end if;
    end loop;
  end loop;

  -- Un turno de caja por día, con sus ventas. Hoy también, ya cerrado: la caja queda libre para probar.
  for k in reverse c_dias - 1..0 loop
    v_abre := ((v_hoy - k) + time '08:00') at time zone 'America/Guatemala';
    -- De madrugada todavía no hay ventas de hoy que inventar.
    continue when k = 0 and v_ahora < v_abre + interval '1 hour';
    v_turno := public.open_cash_session(e, v_caja, '{"100":2,"20":3,"10":4}');
    n := 5 + floor(random() * 5)::int + case when extract(isodow from v_hoy - k) in (5, 6) then 3 else 0 end;
    for i in 1..n loop
      v_ts := case when k > 0 then v_abre + (i - 1) * (interval '10 hours' / n) + random() * interval '20 minutes'
                   else v_abre + (v_ahora - v_abre) * (i::numeric / (n + 1))::float8 end;
      if i in (2, 4) and k in (18, 12, 9, 6, 3) then
        perform pg_temp.vender(e, v_turno, v_ts, v_cli[1 + (k / 3) % cardinality(v_cli)], v_banco, 'fiado');
      else
        perform pg_temp.vender(e, v_turno, v_ts, null, v_banco, case when i % 6 = 0 then 'transferencia' else 'efectivo' end);
      end if;
    end loop;
    v_total := app.session_expected(v_turno);
    perform public.close_cash_session(e, v_turno, pg_temp.billetes(v_total));
    update public.cash_sessions set opened_at = v_abre,
           closed_at = case when k > 0 then v_abre + interval '11 hours' else v_ahora end,
           status = case when k > 1 then 'cuadrada' else 'cerrada' end
     where id = v_turno;
    update public.cash_counts set counted_at = case kind when 'apertura' then v_abre
           else case when k > 0 then v_abre + interval '11 hours' else v_ahora end end where session_id = v_turno;
    update public.audit_log set created_at = v_abre where entity_id = v_turno::text and company_id = e;
  end loop;

  -- Lo que ya vino en transferencia hace días se da por confirmado; lo de ayer y hoy queda por confirmar.
  update public.payments set verification = 'confirmada', verified_by = v_dueno, verified_at = created_at + interval '3 hours'
   where company_id = e and verification = 'por_confirmar' and payment_date < v_hoy - 1;

  -- Mínimos: uno de cada cinco productos queda abajo, para ver la recomendación de compra.
  update public.product_variants v set min_stock = case when right(v.sku, 3)::int % 5 = 0 then ceil(s.hay * 1.4) + 4 else floor(s.hay * 0.3) end
    from (select v2.id, coalesce((select sum(quantity) from public.stock_levels sl join public.locations l on l.id = sl.location_id
                                   where sl.variant_id = v2.id and l.kind = 'interna'), 0) hay
            from public.product_variants v2 where v2.company_id = e) s
   where s.id = v.id;

  -- Un pedido que llega hoy y otro mañana (se ven en «En ruta»).
  for n in 1..2 loop
    select jsonb_agg(jsonb_build_object('presentation_id', g.id, 'variant_id', v.id, 'quantity', 2, 'unit_cost', (t.p->>7)::numeric)) into v_lineas
      from jsonb_array_elements(p_productos) with ordinality t(p, o)
      join public.product_variants v on v.company_id = e and v.sku = p_codigo || '-' || lpad(t.o::text, 3, '0')
      join lateral (select id from public.presentations where product_id = v.product_id order by factor desc limit 1) g on true
     where (t.p->>5)::int = n and t.o % 2 = 1;
    perform public.confirm_purchase_order(e, gen_random_uuid(), jsonb_build_object('supplier_id', v_sup[n],
      'expected_date', v_hoy + n - 1, 'lines', v_lineas));
  end loop;
end $f$;

select pg_temp.sembrar('FARMA', 'Farmacia San Rafael (muestra)', 'farmacia',
$j$[
 ["Droguería Muestra Central","5550-0101","Marta",30,"general",1],
 ["Distribuidora Médica Muestra","5550-0102","Julio",15,"general",3],
 ["Cuidado Personal Muestra","5550-0103","Rosa",8,"pequeno",5]
]$j$,
$j$[
 ["Acetaminofén 500 mg","Genérico","Dolor y fiebre","medicamento","tableta",1,6,38,540,[["Tableta",1,1],["Blíster x10",10,8],["Caja x100",100,65]],{"active_ingredient":"Acetaminofén","concentration":"500 mg","form":"Tableta"}],
 ["Ibuprofeno 400 mg","Genérico","Dolor y fiebre","medicamento","tableta",1,5,55,480,[["Tableta",1,1.5],["Blíster x10",10,12],["Caja x100",100,95]],{"active_ingredient":"Ibuprofeno","concentration":"400 mg","form":"Tableta"}],
 ["Diclofenaco 50 mg","Genérico","Dolor y fiebre","medicamento","tableta",1,4,45,400,[["Tableta",1,1.25],["Blíster x10",10,10],["Caja x100",100,80]],{"active_ingredient":"Diclofenaco","concentration":"50 mg","form":"Tableta"}],
 ["Acetaminofén jarabe infantil 120 ml","Genérico","Dolor y fiebre","medicamento","frasco",1,30,14,360,[["Frasco",1,25]],{"active_ingredient":"Acetaminofén","concentration":"160 mg/5 ml","form":"Jarabe"}],
 ["Loratadina 10 mg","Genérico","Gripe y alergia","medicamento","tableta",1,5,40,500,[["Tableta",1,1.5],["Blíster x10",10,12],["Caja x100",100,85]],{"active_ingredient":"Loratadina","concentration":"10 mg","form":"Tableta"}],
 ["Cetirizina 10 mg","Genérico","Gripe y alergia","medicamento","tableta",1,4,48,45,[["Tableta",1,1.75],["Blíster x10",10,14],["Caja x100",100,98]],{"active_ingredient":"Cetirizina","concentration":"10 mg","form":"Tableta"}],
 ["Antigripal en sobre","Muestra","Gripe y alergia","medicamento","sobre",1,6,60,300,[["Sobre",1,4],["Caja x25",25,90]],{"active_ingredient":"Acetaminofén + clorfeniramina","form":"Polvo"}],
 ["Jarabe para la tos 120 ml","Muestra","Gripe y alergia","medicamento","frasco",2,25,21,28,[["Frasco",1,38]],{"active_ingredient":"Dextrometorfano","form":"Jarabe"}],
 ["Omeprazol 20 mg","Genérico","Estómago","medicamento","capsula",2,5,42,420,[["Cápsula",1,1.5],["Blíster x10",10,12],["Caja x100",100,90]],{"active_ingredient":"Omeprazol","concentration":"20 mg","form":"Cápsula"}],
 ["Antiácido masticable","Muestra","Estómago","medicamento","tableta",2,6,50,390,[["Tableta",1,1.5],["Caja x100",100,95]],{"active_ingredient":"Carbonato de calcio","form":"Tableta"}],
 ["Suero oral","Muestra","Estómago","medicamento","sobre",2,8,45,600,[["Sobre",1,3.5],["Caja x25",25,75]],{"active_ingredient":"Sales de rehidratación","form":"Polvo"}],
 ["Loperamida 2 mg","Genérico","Estómago","medicamento","tableta",2,3,50,330,[["Tableta",1,1.75],["Blíster x10",10,14],["Caja x100",100,100]],{"active_ingredient":"Loperamida","concentration":"2 mg","form":"Tableta"}],
 ["Amoxicilina 500 mg","Genérico","Con receta","medicamento","capsula",2,4,70,450,[["Cápsula",1,2],["Blíster x10",10,18],["Caja x100",100,140]],{"active_ingredient":"Amoxicilina","concentration":"500 mg","form":"Cápsula","sale_condition":"receta"}],
 ["Azitromicina 500 mg","Genérico","Con receta","medicamento","tableta",2,20,18,380,[["Caja x3",3,38]],{"active_ingredient":"Azitromicina","concentration":"500 mg","form":"Tableta","sale_condition":"receta"}],
 ["Losartán 50 mg","Genérico","Presión y azúcar","medicamento","tableta",2,5,55,510,[["Tableta",1,1.75],["Blíster x10",10,15],["Caja x100",100,110]],{"active_ingredient":"Losartán","concentration":"50 mg","form":"Tableta","sale_condition":"receta"}],
 ["Metformina 850 mg","Genérico","Presión y azúcar","medicamento","tableta",2,5,45,470,[["Tableta",1,1.5],["Blíster x10",10,12],["Caja x100",100,90]],{"active_ingredient":"Metformina","concentration":"850 mg","form":"Tableta","sale_condition":"receta"}],
 ["Vitamina C 500 mg","Muestra","Vitaminas","medicamento","tableta",1,6,55,600,[["Tableta",1,1.5],["Caja x100",100,110]],{"active_ingredient":"Ácido ascórbico","concentration":"500 mg","form":"Tableta masticable"}],
 ["Complejo B","Muestra","Vitaminas","medicamento","tableta",1,4,60,520,[["Tableta",1,1.75],["Caja x100",100,120]],{"active_ingredient":"Vitaminas B1, B6 y B12","form":"Tableta"}],
 ["Alcohol en gel 250 ml","Muestra","Curación","presentacion","unidad",3,36,11,null,[["Unidad",1,20]]],
 ["Alcohol 70 % 500 ml","Muestra","Curación","presentacion","unidad",3,30,10,null,[["Unidad",1,18]]],
 ["Gasa estéril","Muestra","Curación","presentacion","sobre",3,6,50,null,[["Sobre",1,1.5],["Caja x50",50,70]]],
 ["Curitas","Muestra","Curación","presentacion","unidad",3,8,20,null,[["Unidad",1,0.5],["Caja x100",100,35]]],
 ["Mascarilla desechable","Muestra","Curación","presentacion","unidad",3,10,18,null,[["Unidad",1,1],["Caja x50",50,30]]],
 ["Termómetro digital","Muestra","Aparatos","presentacion","unidad",3,14,28,null,[["Unidad",1,50]]],
 ["Pañal etapa 3","Muestra","Bebé","presentacion","unidad",3,8,70,null,[["Unidad",1,3],["Paquete x40",40,105]]],
 ["Toallitas húmedas","Muestra","Bebé","presentacion","unidad",3,30,12,null,[["Paquete",1,20]]]
]$j$,
$j$[["Clínica Muestra Norte","1234567","5550-0201",2500,15],["Ana Pérez (muestra)","2345678","5550-0202",400,8],["Hogar de Ancianos Muestra","3456789","5550-0203",3000,30]]$j$);

commit;
