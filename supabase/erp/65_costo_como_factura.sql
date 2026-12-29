-- =====================================================================
-- 65_costo_como_factura.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Guardar el costo de compras y pedidos tal como viene en el
--            documento: lo comprado a Q80.00 se registra a Q80.00.
--
-- POR QUÉ EXISTE: Decisión del dueño (29-dic-2026): ni él ni sus clientes
--            manejan el IVA; lo trabaja el contador con las facturas. Antes
--            la app dividía entre 1.12 el costo del régimen general.
--
-- REGLAS:
--   - cost_as_paid = true: unit_cost es lo que dice el documento. false (todo
--     lo anterior): se guardó sin IVA si el proveedor es régimen general.
--   - La app lo manda en cada línea ("cost_as_paid"); sin ese dato, como antes.
--     Al revisar un pedido se toma de la línea del pedido.
--   - No cambia compras, inventario, deudas ni asientos ya guardados.
--   - Copia de 30 (order_line_insert), 60 (purchase_receipt_core), 46
--     (panel_received) y 49 (business_report) con ese dato. Si se vuelve a
--     correr alguno de esos archivos, hay que correr este otra vez.
--   - Re-ejecutable.
--
-- DEPENDE DE: 30, 46, 49, 60. No necesita el 58 ni el 64.
-- PROBADO EN: tests/costo_como_factura.mjs
-- USADO EN:   lib/recepcion.ts, lib/pedidos.ts, services/erp/{compra,pedido,
--             costoPapel,historialProducto,historialProveedor}Service.ts
-- =====================================================================

alter table public.purchase_order_lines
  add column if not exists cost_as_paid boolean not null default false;
alter table public.purchase_receipt_lines
  add column if not exists cost_as_paid boolean not null default false;

-- Una línea del pedido (30).
create or replace function app.order_line_insert(p_company uuid, p_order uuid, l jsonb, p_bonus_of uuid)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_pres    public.presentations%rowtype;
  v_variant uuid := (l->>'variant_id')::uuid;
  v_qty     numeric := (l->>'quantity')::numeric;
  v_cost    numeric := case when p_bonus_of is null then (l->>'unit_cost')::numeric else 0 end;
  v_id      uuid;
begin
  select * into v_pres from public.presentations
   where id = (l->>'presentation_id')::uuid and company_id = p_company and purchasable;
  if v_pres.id is null or not exists (select 1 from public.product_variants
                                        where id = v_variant and product_id = v_pres.product_id)
     or v_qty is null or round(v_qty, 3) <= 0 or v_cost is null or v_cost < 0 then
    perform app.fail('LINEA_INVALIDA', coalesce(l->>'presentation_id', ''));
  end if;
  if p_bonus_of is null and exists (select 1 from public.purchase_order_lines
                                     where order_id = p_order and presentation_id = v_pres.id
                                       and variant_id = v_variant and not is_bonus) then
    perform app.fail('LINEA_REPETIDA', v_pres.id::text);
  end if;
  insert into public.purchase_order_lines (order_id, presentation_id, variant_id, quantity, factor, unit_cost,
                                           is_bonus, bonus_of, cost_as_paid)
  values (p_order, v_pres.id, v_variant, v_qty, v_pres.factor, round(v_cost, 4), p_bonus_of is not null, p_bonus_of,
          coalesce((l->>'cost_as_paid')::boolean, false))
  returning id into v_id;
  return v_id;
end;
$$;

-- La recepción (60).
create or replace function app.purchase_receipt_core(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_existing uuid;
  v_id       uuid := gen_random_uuid();
  v_supplier uuid := (p_payload->>'supplier_id')::uuid;
  v_loc      uuid := (p_payload->>'location_id')::uuid;
  v_from     uuid;
  l          jsonb;
  v_pres     public.presentations%rowtype;
  v_variant  uuid;
  v_qty      numeric;
  v_cost     numeric;
  v_bonus    boolean;
  v_lot      uuid;
  v_line     uuid;
  v_value    numeric := 0;
begin
  v_existing := app.idem_begin(p_company, p_key, 'receipt', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  perform app.assert_period_open(p_company, app.gt_today());
  if not exists (select 1 from public.suppliers where id = v_supplier and company_id = p_company and not archived) then
    perform app.fail('PROVEEDOR_INVALIDO');
  end if;
  if app.location_kind(p_company, v_loc) <> 'interna' then
    perform app.fail('UBICACION_INVALIDA', 'se recibe en tienda o bodega');
  end if;
  if jsonb_array_length(coalesce(p_payload->'lines', '[]'::jsonb)) = 0 then
    perform app.fail('RECEPCION_VACIA');
  end if;
  v_from := app.system_location(p_company, 'proveedores');
  insert into public.purchase_receipts (id, company_id, supplier_id, order_id, location_id, idempotency_key, request_hash)
  values (v_id, p_company, v_supplier, (p_payload->>'order_id')::uuid, v_loc, p_key, app.payload_hash(p_payload));

  for l in select value from jsonb_array_elements(p_payload->'lines') loop
    select * into v_pres from public.presentations
     where id = (l->>'presentation_id')::uuid and company_id = p_company and purchasable;
    v_variant := (l->>'variant_id')::uuid;
    v_qty := (l->>'quantity')::numeric;
    v_bonus := coalesce((l->>'is_bonus')::boolean, false);
    v_cost := case when v_bonus then 0 else (l->>'unit_cost')::numeric end;
    if v_pres.id is null or not exists (select 1 from public.product_variants
                                          where id = v_variant and product_id = v_pres.product_id)
       or v_qty is null or v_qty <= 0 or v_cost is null or v_cost < 0 then
      perform app.fail('LINEA_INVALIDA', coalesce(l->>'presentation_id', ''));
    end if;
    v_lot := app.line_lot(p_company, v_variant, l);
    insert into public.purchase_receipt_lines (receipt_id, order_line_id, presentation_id, variant_id, lot_code,
                                               expiry_date, lot_id, quantity, factor, unit_cost, is_bonus, cost_as_paid)
    values (v_id, (l->>'order_line_id')::uuid, v_pres.id, v_variant, l->>'lot_code', (l->>'expiry_date')::date,
            v_lot, v_qty, v_pres.factor, v_cost, v_bonus,
            -- Al revisar un pedido el costo sale de su línea: también cómo se anotó.
            coalesce((l->>'cost_as_paid')::boolean,
                     (select ol.cost_as_paid from public.purchase_order_lines ol
                        join public.purchase_orders o on o.id = ol.order_id and o.company_id = p_company
                       where ol.id = (l->>'order_line_id')::uuid), false))
    returning id into v_line;
    perform app.post_stock_move(p_company, v_variant, v_lot, v_from, v_loc, v_qty * v_pres.factor,
                                round(v_cost / v_pres.factor, 4), 'receipt', v_id, v_line);
    v_value := v_value + round(v_qty * v_cost, 2);
    update public.purchase_order_lines ol set qty_received = qty_received + v_qty
     where ol.id = (l->>'order_line_id')::uuid
       and exists (select 1 from public.purchase_orders o where o.id = ol.order_id and o.company_id = p_company);
  end loop;

  -- Mercadería que entró y aún no se factura (C05): se cruza con la factura.
  perform app.post_ledger(p_company, app.gt_today(), 'Recepción de compra', 'receipt', v_id, jsonb_build_array(
    jsonb_build_object('account', 'inventario', 'debit', v_value),
    jsonb_build_object('account', 'recepciones_por_facturar', 'credit', v_value, 'supplier_id', v_supplier)));
  update public.purchase_receipts
     set status = 'confirmada', number = app.next_number(p_company, 'R'), confirmed_by = auth.uid(), confirmed_at = now()
   where id = v_id;
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'compra.recibir', 'purchase_receipts', v_id::text, null, jsonb_build_object('valor', v_value));
  return v_id;
end;
$$;

-- Lo recibido hoy en el Dashboard (46).
create or replace function app.panel_received(p_company uuid, p_hoy date)
returns jsonb language sql stable security definer set search_path = '' as $$
  with tasa as (
    select 0.12::numeric as iva   -- IVA de Guatemala (lib/constants.ts TASA_IVA), como en 26
  ), hoy as (
    select r.id, r.number, sp.name as proveedor, r.confirmed_at,
           round(coalesce(sum(l.quantity * l.unit_cost
                 * case when sp.tax_regime = 'general' and not l.cost_as_paid then 1 + t.iva else 1 end), 0), 2) as valor
      from tasa t, public.purchase_receipts r
      join public.suppliers sp on sp.id = r.supplier_id
      left join public.purchase_receipt_lines l on l.receipt_id = r.id
     where r.company_id = p_company and r.status = 'confirmada' and r.business_date = p_hoy
     group by r.id, r.number, sp.name, sp.tax_regime, r.confirmed_at, t.iva
  )
  select jsonb_build_object(
    'total', (select coalesce(sum(valor), 0) from hoy),
    'cantidad', (select count(*) from hoy),
    'entregas', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'proveedor', x.proveedor,
                                                              'numero', x.number, 'valor', x.valor)
                                           order by x.valor desc)
                            from (select * from hoy order by valor desc, confirmed_at desc limit 5) x),
                         '[]'::jsonb));
$$;

-- Reporte del negocio (49): cuánto se le ha comprado a cada proveedor.
create or replace function public.business_report(p_company uuid, p_desde date, p_hasta date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_dias int := p_hasta - p_desde + 1;
begin
  perform app.require_permission(p_company, 'reportes.ver');
  if p_desde is null or p_hasta is null or p_hasta < p_desde or p_hasta - p_desde > 366 then
    perform app.fail('PERIODO_INVALIDO', p_desde || ' a ' || p_hasta);
  end if;

  return (
    with conf as (
      select s.id, s.business_date, s.total, s.cost_total, s.customer_id,
             extract(isodow from s.business_date)::int as dia,
             extract(hour from s.confirmed_at at time zone 'America/Guatemala')::int as hora
        from public.sales s
       where s.company_id = p_company and s.status = 'confirmada'
         and s.business_date between p_desde and p_hasta
    ), antes as (
      select coalesce(sum(s.total), 0) as total, coalesce(sum(s.cost_total), 0) as costo, count(*) as ventas
        from public.sales s
       where s.company_id = p_company and s.status = 'confirmada'
         and s.business_date between p_desde - v_dias and p_desde - 1
    ), lineas as (
      select pr.id as producto_id, sl.sale_id, c.business_date, sl.base_qty, sl.line_total,
             sl.base_qty * sl.unit_cost as costo
        from public.sale_lines sl
        join conf c on c.id = sl.sale_id
        join public.presentations p on p.id = sl.presentation_id
        join public.products pr on pr.id = p.product_id
    ), existe as (
      select v.product_id, sum(vc.qty_on_hand) as cantidad, sum(vc.qty_on_hand * vc.avg_cost) as valor
        from public.variant_costs vc
        join public.product_variants v on v.id = vc.variant_id
       where vc.company_id = p_company
       group by v.product_id
    ), vendidos as (
      select l.producto_id, sum(l.base_qty) as unidades, sum(l.line_total) as total, round(sum(l.costo), 2) as costo,
             count(distinct l.sale_id) as ventas, count(distinct l.business_date) as dias
        from lineas l group by l.producto_id
    )
    select jsonb_build_object(
      'desde', p_desde, 'hasta', p_hasta, 'dias', v_dias,
      'total', (select coalesce(sum(total), 0) from conf),
      'costo', (select coalesce(sum(cost_total), 0) from conf),
      'ventas', (select count(*) from conf),
      'antes', (select jsonb_build_object('total', total, 'costo', costo, 'ventas', ventas) from antes),
      'horarios', coalesce((
        select jsonb_agg(jsonb_build_object('dia', t.dia, 'hora', t.hora, 'total', t.total, 'ventas', t.ventas) order by t.dia, t.hora)
          from (select dia, hora, sum(total) as total, count(*) as ventas
                  from conf where hora is not null group by dia, hora) t), '[]'::jsonb),
      'categorias', coalesce((
        select jsonb_agg(jsonb_build_object('categoria', t.nombre, 'total', t.total, 'costo', t.costo, 'ventas', t.ventas) order by t.total desc)
          from (select coalesce(ca.name, 'Sin categoría') as nombre, sum(l.line_total) as total,
                       round(sum(l.costo), 2) as costo, count(distinct l.sale_id) as ventas
                  from lineas l
                  join public.products pr on pr.id = l.producto_id
                  left join public.categories ca on ca.id = pr.category_id
                 group by ca.id, ca.name) t), '[]'::jsonb),
      'productos', coalesce((
        select jsonb_agg(jsonb_build_object('id', t.producto_id, 'producto', t.name, 'categoria', t.categoria, 'unidad', t.unidad,
                                            'unidades', t.unidades, 'total', t.total, 'costo', t.costo, 'ventas', t.ventas,
                                            'dias', t.dias, 'existencia', t.existencia) order by t.total desc)
          from (select ve.*, pr.name, coalesce(ca.name, 'Sin categoría') as categoria, lower(u.name) as unidad,
                       coalesce(e.cantidad, 0) as existencia
                  from vendidos ve
                  join public.products pr on pr.id = ve.producto_id
                  join public.units u on u.code = pr.base_unit
                  left join public.categories ca on ca.id = pr.category_id
                  left join existe e on e.product_id = pr.id
                 order by ve.total desc limit 200) t), '[]'::jsonb),
      'sin_venta', coalesce((
        select jsonb_agg(jsonb_build_object('id', t.id, 'producto', t.name, 'unidad', t.unidad, 'existencia', t.cantidad,
                                            'valor', t.valor) order by t.valor desc)
          from (select pr.id, pr.name, lower(u.name) as unidad, e.cantidad, round(e.valor, 2) as valor
                  from existe e
                  join public.products pr on pr.id = e.product_id
                  join public.units u on u.code = pr.base_unit
                 where e.cantidad > 0 and not pr.archived
                   and not exists (select 1 from vendidos ve where ve.producto_id = pr.id)
                 order by e.valor desc limit 50) t), '[]'::jsonb),
      'clientes', coalesce((
        select jsonb_agg(jsonb_build_object('id', t.id, 'nombre', t.name, 'veces', t.veces, 'total', t.total,
                                            'primera', t.primera, 'ultima', t.ultima) order by t.veces desc, t.total desc)
          from (select cu.id, cu.name, count(*) as veces, sum(c.total) as total,
                       min(c.business_date) as primera, max(c.business_date) as ultima
                  from conf c join public.customers cu on cu.id = c.customer_id
                 where not (cu.nit = 'CF' and lower(trim(cu.name)) = 'consumidor final')
                 group by cu.id, cu.name order by count(*) desc, sum(c.total) desc limit 10) t), '[]'::jsonb),
      'proveedores', coalesce((
        select jsonb_agg(jsonb_build_object('id', t.id, 'nombre', t.name, 'veces', t.veces, 'total', t.total,
                                            'primera', t.primera, 'ultima', t.ultima) order by t.veces desc, t.total desc)
          from (select su.id, su.name, count(distinct r.id) as veces,
                       -- Lo anterior al 65 se guardó sin IVA; lo nuevo, como vino en el documento.
                       round(coalesce(sum(rl.quantity * rl.unit_cost
                             * case when su.tax_regime = 'general' and not rl.cost_as_paid then 1.12 else 1 end), 0), 2) as total,
                       min(r.business_date) as primera, max(r.business_date) as ultima
                  from public.purchase_receipts r
                  join public.suppliers su on su.id = r.supplier_id
                  left join public.purchase_receipt_lines rl on rl.receipt_id = r.id
                 where r.company_id = p_company and r.status = 'confirmada'
                   and r.business_date between p_desde and p_hasta
                 group by su.id, su.name, su.tax_regime order by count(distinct r.id) desc limit 10) t), '[]'::jsonb))
  );
end;
$$;

-- "create or replace" conserva los permisos; se repiten por seguridad.
revoke all on function app.order_line_insert(uuid, uuid, jsonb, uuid) from public, anon, authenticated;
revoke all on function app.purchase_receipt_core(uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function app.panel_received(uuid, date) from public, anon, authenticated;
revoke execute on function public.business_report(uuid, date, date) from public, anon;
grant execute on function public.business_report(uuid, date, date) to authenticated;

notify pgrst, 'reload schema';
