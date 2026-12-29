-- =====================================================================
-- 60_compra_en_ruta.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: «Realizar una compra»: se compra y se paga (o se debe) hoy, y la
--            mercadería entra al inventario cuando alguien la revisa al llegar.
--            También: el Cajero revisa lo que llega contra el ticket.
--
-- POR QUÉ EXISTE: La base no dejaba registrar ni pagar una compra sin
--            recepción (dueño, 28-dic-2026; docs/PROPUESTA_COMPRAS.md, etapa 3).
--
-- REGLAS:
--   - Es un pedido (30) con su factura desde el inicio: paid_invoice_id.
--   - Al comprar: Debe «recepciones por facturar» (lo pagado que no ha llegado)
--     e IVA, Haber cuentas por pagar. Al recibir: Debe inventario, Haber
--     «recepciones por facturar». Con todo adentro esa cuenta queda en cero.
--   - Revisar solo anota cuánto llegó, su lote y dónde se guarda. Producto,
--     presentación y costo salen del pedido: quien revisa no los cambia.
--   - No se recibe más de lo que falta. Lo que falta queda por recibir.
--   - Lo que ya no va a llegar de una compra pagada es una pérdida: la anota
--     quien puede anular compras. Si no llegó nada, se anula la compra.
--   - compra.revisar es nuevo: Dueño, Gerente, Bodeguero y Cajero.
--   - Si se vuelve a correr 11 o 30, hay que correr este otra vez.
--   - Re-ejecutable. No cambia compras, pedidos ni entregas existentes.
--
-- DEPENDE DE: 01 a 57 (redefine confirm_purchase_receipt de 11 y
--            close_purchase_order de 30). No necesita el 58 ni el 59.
-- PROBADO EN: tests/compra_en_ruta.mjs
-- USADO EN:   services/erp/rutaService.ts, pedidoService.ts
-- =====================================================================

insert into public.permissions (code, description)
values ('compra.revisar', 'Revisar lo que llega contra el ticket')
on conflict do nothing;
insert into public.role_permissions (role_code, permission_code)
values ('dueno', 'compra.revisar'), ('gerente', 'compra.revisar'), ('bodeguero', 'compra.revisar'), ('cajero', 'compra.revisar')
on conflict do nothing;

alter table public.purchase_orders
  add column if not exists paid_invoice_id uuid references public.supplier_invoices(id);
create unique index if not exists purchase_orders_paid_invoice_uidx
  on public.purchase_orders (paid_invoice_id) where paid_invoice_id is not null;

-- ---------------------------------------------------------------------
-- La recepción de 11, sin el permiso: lo pide quien la llama.
-- ---------------------------------------------------------------------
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
                                               expiry_date, lot_id, quantity, factor, unit_cost, is_bonus)
    values (v_id, (l->>'order_line_id')::uuid, v_pres.id, v_variant, l->>'lot_code', (l->>'expiry_date')::date,
            v_lot, v_qty, v_pres.factor, v_cost, v_bonus)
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

create or replace function public.confirm_purchase_receipt(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_permission(p_company, 'compra.recibir');
  if exists (select 1 from public.purchase_orders
              where id = (p_payload->>'order_id')::uuid and company_id = p_company and paid_invoice_id is not null) then
    perform app.fail('COMPRA_EN_RUTA', 'se recibe con la revisión');
  end if;
  return app.purchase_receipt_core(p_company, p_key, p_payload);
end;
$$;

-- Lo pagado que todavía no ha llegado, al costo de la compra.
create or replace function app.route_pending_value(p_order uuid)
returns numeric language sql stable set search_path = '' as $$
  select coalesce((select sum(round(quantity * unit_cost, 2)) from public.purchase_order_lines where order_id = p_order), 0)
       - coalesce((select sum(round(rl.quantity * rl.unit_cost, 2))
                     from public.purchase_receipt_lines rl join public.purchase_receipts r on r.id = rl.receipt_id
                    where r.order_id = p_order and r.status = 'confirmada'), 0);
$$;

-- Deja en cero «recepciones por facturar» de una compra: centavos de redondeo o lo que no llegó.
create or replace function app.settle_route(p_order public.purchase_orders, p_account text, p_text text)
returns void language plpgsql set search_path = '' as $$
declare
  v_rest numeric := app.route_pending_value(p_order.id);
begin
  perform app.post_ledger(p_order.company_id, app.gt_today(), p_text || ' ' || p_order.number,
    'route_purchase_fix', p_order.paid_invoice_id, jsonb_build_array(
      jsonb_build_object('account', p_account, 'debit', greatest(v_rest, 0), 'credit', greatest(-v_rest, 0)),
      jsonb_build_object('account', 'recepciones_por_facturar', 'debit', greatest(-v_rest, 0), 'credit', greatest(v_rest, 0),
                         'supplier_id', p_order.supplier_id)));
end;
$$;

-- =====================================================================
-- Realizar una compra. Devuelve el id de la factura; el pago se registra
-- después con pay_supplier (39), como en cualquier compra.
-- p_payload = lo de confirm_purchase_order (30) + "invoice": {"doc_kind",
--   "fel_series"?,"fel_number"?,"invoice_date","due_date"?,"subtotal","discount"?,"vat"?,"total"}
-- Sin documento o sin número: fel_number vacío toma el número del pedido.
-- =====================================================================
create or replace function public.confirm_route_purchase(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_id       uuid := gen_random_uuid();
  v_order    public.purchase_orders%rowtype;
  d          jsonb := p_payload->'invoice';
  v_kind     text := d->>'doc_kind';
  v_sub      numeric := round((d->>'subtotal')::numeric, 2);
  v_disc     numeric := round(coalesce((d->>'discount')::numeric, 0), 2);
  v_vat      numeric := round(coalesce((d->>'vat')::numeric, 0), 2);
  v_total    numeric := round((d->>'total')::numeric, 2);
  v_date     date := (d->>'invoice_date')::date;
  v_number   text;
  v_pedido   uuid;
  v_goods    numeric;
  v_diff     numeric;
  v_entry    uuid;
begin
  perform app.require_permission(p_company, 'compra.pedir');
  perform app.require_permission(p_company, 'compra.facturar');
  v_existing := app.idem_begin(p_company, p_key, 'route_purchase', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  if v_kind is null or v_kind not in ('factura', 'recibo', 'sin_documento') then
    perform app.fail('DOCUMENTO_INVALIDO', 'falta el tipo de documento');
  end if;
  if v_kind <> 'factura' and v_vat <> 0 then
    perform app.fail('TOTALES_NO_CUADRAN', 'un recibo no lleva IVA');
  end if;
  if v_total is null or v_total <= 0 or v_sub is null or v_date is null or v_total <> v_sub - v_disc + v_vat then
    perform app.fail('TOTALES_NO_CUADRAN', 'subtotal − descuento + IVA debe ser el total');
  end if;
  if v_date > app.gt_today() then
    perform app.fail('FECHA_INVALIDA', 'la compra no puede ser de un día que no ha llegado');
  end if;

  v_pedido := public.confirm_purchase_order(p_company, md5(p_key::text || ':pedido')::uuid, p_payload - 'invoice');
  select * into v_order from public.purchase_orders where id = v_pedido;
  v_number := coalesce(nullif(trim(d->>'fel_number'), ''), v_order.number);
  begin
    insert into public.supplier_invoices (id, company_id, supplier_id, doc_kind, fel_series, fel_number,
                                          invoice_date, due_date, status, subtotal, discount, vat, total,
                                          idempotency_key, confirmed_at)
    select v_id, p_company, s.id, v_kind, upper(trim(coalesce(d->>'fel_series', ''))), v_number,
           v_date, coalesce((d->>'due_date')::date, v_date + s.credit_days),
           'confirmada', v_sub, v_disc, v_vat, v_total, p_key, now()
      from public.suppliers s where s.id = v_order.supplier_id;
  exception when unique_violation then
    perform app.fail('FACTURA_DUPLICADA', 'esa serie y número ya están registrados');
  end;
  update public.purchase_orders set paid_invoice_id = v_id where id = v_order.id;

  v_goods := app.route_pending_value(v_order.id);
  v_diff := (v_sub - v_disc) - v_goods;
  v_entry := app.post_ledger(p_company, v_date, 'Compra en ruta ' || v_order.number, 'supplier_invoice', v_id, jsonb_build_array(
    jsonb_build_object('account', 'recepciones_por_facturar', 'debit', v_goods, 'supplier_id', v_order.supplier_id),
    jsonb_build_object('account', 'diferencia_compras', 'debit', greatest(v_diff, 0), 'credit', greatest(-v_diff, 0)),
    jsonb_build_object('account', 'iva_credito', 'debit', v_vat),
    jsonb_build_object('account', 'cxp', 'credit', v_total, 'supplier_id', v_order.supplier_id)));
  update public.supplier_invoices set ledger_entry_id = v_entry where id = v_id;
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'compra.en_ruta', 'supplier_invoices', v_id::text, null, p_payload);
  return v_id;
end;
$$;

-- =====================================================================
-- Revisar lo que llegó (compra en ruta o pedido). Devuelve la recepción.
-- p_payload = {"order_id","location_id",
--   "lines":[{"order_line_id","quantity","lot_code"?,"expiry_date"?}]}
-- =====================================================================
create or replace function public.review_purchase_order(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_order    public.purchase_orders%rowtype;
  v_lines    jsonb;
  v_bad      text;
  v_id       uuid;
begin
  perform app.require_permission(p_company, 'compra.revisar');
  v_existing := app.idem_begin(p_company, p_key, 'order_review', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  -- Primero la factura y después el pedido, igual que al anular la compra.
  perform 1 from public.supplier_invoices i join public.purchase_orders o on o.paid_invoice_id = i.id
    where o.id = (p_payload->>'order_id')::uuid and o.company_id = p_company for update of i;
  select * into v_order from public.purchase_orders
   where id = (p_payload->>'order_id')::uuid and company_id = p_company for update;
  if v_order.id is null then
    perform app.fail('PEDIDO_INVALIDO');
  end if;
  if v_order.status not in ('confirmada', 'recibida_parcial') then
    perform app.fail('ENTREGA_CERRADA', v_order.number);
  end if;
  if jsonb_array_length(coalesce(p_payload->'lines', '[]'::jsonb)) = 0 then
    perform app.fail('RECEPCION_VACIA');
  end if;
  -- Sumado por línea: la misma puede venir en varios lotes.
  select string_agg(x.id::text, ', ') into v_bad from (
    select (l->>'order_line_id')::uuid as id, sum((l->>'quantity')::numeric) as q,
           bool_or(coalesce((l->>'quantity')::numeric, 0) <= 0) as mala
      from jsonb_array_elements(p_payload->'lines') l group by 1) x
    left join public.purchase_order_lines ol on ol.id = x.id and ol.order_id = v_order.id
   where ol.id is null or x.mala;
  if v_bad is not null then
    perform app.fail('LINEA_PEDIDO_INVALIDA', v_bad);
  end if;
  if exists (select 1 from public.purchase_order_lines ol
              join (select (l->>'order_line_id')::uuid as id, sum((l->>'quantity')::numeric) as q
                      from jsonb_array_elements(p_payload->'lines') l group by 1) x on x.id = ol.id
             where x.q > ol.quantity - ol.qty_received) then
    perform app.fail('LLEGO_DE_MAS', v_order.number);
  end if;

  select jsonb_agg(jsonb_build_object('order_line_id', ol.id, 'presentation_id', ol.presentation_id,
           'variant_id', ol.variant_id, 'quantity', l->'quantity', 'unit_cost', ol.unit_cost, 'is_bonus', ol.is_bonus,
           'lot_code', l->'lot_code', 'expiry_date', l->'expiry_date'))
    into v_lines
    from jsonb_array_elements(p_payload->'lines') l
    join public.purchase_order_lines ol on ol.id = (l->>'order_line_id')::uuid;
  v_id := app.purchase_receipt_core(p_company, md5(p_key::text || ':recepcion')::uuid, jsonb_build_object(
    'supplier_id', v_order.supplier_id, 'location_id', p_payload->>'location_id', 'order_id', v_order.id, 'lines', v_lines));

  if v_order.paid_invoice_id is not null then
    insert into public.supplier_invoice_receipts (invoice_id, receipt_id) values (v_order.paid_invoice_id, v_id);
    if exists (select 1 from public.purchase_orders where id = v_order.id and status = 'recibida') then
      perform app.settle_route(v_order, 'diferencia_compras', 'Redondeo de la compra');
    end if;
  end if;
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'compra.revisar', 'purchase_receipts', v_id::text, null, p_payload);
  return v_id;
end;
$$;

-- =====================================================================
-- 30, más la compra ya pagada: lo que no va a llegar es una pérdida.
-- =====================================================================
create or replace function public.close_purchase_order(p_company uuid, p_order uuid, p_reason text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_order  public.purchase_orders%rowtype;
  v_status text;
begin
  perform app.require_permission(p_company, 'compra.pedir');
  if length(trim(coalesce(p_reason, ''))) < 5 then
    perform app.fail('MOTIVO_REQUERIDO', 'explicá por qué se cierra');
  end if;
  select * into v_order from public.purchase_orders
   where id = p_order and company_id = p_company for update;
  if v_order.id is null then
    perform app.fail('PEDIDO_INVALIDO');
  end if;
  if v_order.status = 'recibida' then
    perform app.fail('PEDIDO_COMPLETO', v_order.number);
  end if;
  if v_order.status not in ('confirmada', 'recibida_parcial') then
    perform app.fail('PEDIDO_CERRADO', v_order.number);
  end if;
  v_status := case when exists (select 1 from public.purchase_order_lines
                                 where order_id = v_order.id and qty_received > 0)
                   then 'cerrada' else 'anulada' end;
  if v_order.paid_invoice_id is not null then
    perform app.require_permission(p_company, 'compra.anular');
    if v_status = 'anulada' then
      perform app.fail('COMPRA_SIN_LLEGAR', v_order.number);
    end if;
    perform app.settle_route(v_order, 'perdidas_inventario', 'No llegó de la compra');
  end if;
  update public.purchase_orders
     set status = v_status, closed_by = auth.uid(), closed_at = now(), close_reason = trim(p_reason)
   where id = v_order.id;
  perform app.audit(p_company, 'compra.cerrar_pedido', 'purchase_orders', v_order.id::text,
    jsonb_build_object('status', v_order.status), jsonb_build_object('status', v_status), trim(p_reason));
  return v_status;
end;
$$;

-- =====================================================================
-- Al anular la compra (27/28) su pedido deja de esperarse y se devuelve lo
-- asentado por redondeo o por lo que no llegó. Lo que ya entró sigue las
-- reglas de void_purchase: se queda o sale con sus entregas.
-- =====================================================================
create or replace function app.void_route_order()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_order public.purchase_orders%rowtype;
  v_entry record;
begin
  select * into v_order from public.purchase_orders where paid_invoice_id = new.id for update;
  if v_order.id is null then
    return null;
  end if;
  for v_entry in
    select e.id, e.entry_date from public.ledger_entries e
     where e.company_id = new.company_id and e.document_type = 'route_purchase_fix' and e.document_id = new.id
       and e.reverses_id is null and not exists (select 1 from public.ledger_entries r where r.reverses_id = e.id)
  loop
    perform app.reverse_entry_on(v_entry.id, v_entry.entry_date, 'Anulación de la compra ' || v_order.number);
  end loop;
  update public.purchase_orders
     set status = case when exists (select 1 from public.purchase_order_lines where order_id = v_order.id and qty_received > 0)
                       then 'cerrada' else 'anulada' end,
         closed_by = auth.uid(), closed_at = now(), close_reason = new.void_reason
   where id = v_order.id;
  return null;
end;
$$;
drop trigger if exists supplier_invoices_void_route on public.supplier_invoices;
create trigger supplier_invoices_void_route after update of status on public.supplier_invoices
  for each row when (new.status = 'anulada' and old.status <> 'anulada') execute function app.void_route_order();

-- =====================================================================
-- Seguimiento de pedidos y compras en ruta (solo lectura): si ya se compró,
-- cuánto se pagó, quién compró y quién revisó. Los nombres solo los ve quien
-- compra o recibe; user_profiles no deja leer el nombre de otra persona.
-- =====================================================================
create or replace function public.purchase_order_tracking(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_names boolean;
begin
  if not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO', 'pedidos');
  end if;
  v_names := app.has_permission(p_company, 'compra.revisar') or app.has_permission(p_company, 'compra.recibir')
          or app.has_permission(p_company, 'compra.pedir') or app.has_permission(p_company, 'compra.facturar');
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'pedido_id', o.id, 'estado', o.status, 'compra_id', i.id, 'tipo', i.doc_kind, 'serie', i.fel_series, 'numero', i.fel_number,
             'total', i.total, 'pagado', i.amount_paid,
             'compro', case when v_names then (select u.full_name from public.user_profiles u where u.id = o.created_by) end,
             'revisaron', case when v_names then (
               select string_agg(distinct u.full_name, ', ')
                 from public.purchase_receipts r join public.user_profiles u on u.id = r.confirmed_by
                where r.order_id = o.id and r.status = 'confirmada') end))
      from (select id, status, paid_invoice_id, created_by from public.purchase_orders
             where company_id = p_company and status <> 'borrador' order by created_at desc limit 500) o
      left join public.supplier_invoices i on i.id = o.paid_invoice_id), '[]'::jsonb);
end;
$$;

revoke all on function app.purchase_receipt_core(uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function app.route_pending_value(uuid) from public, anon, authenticated;
revoke all on function app.settle_route(public.purchase_orders, text, text) from public, anon, authenticated;
revoke all on function app.void_route_order() from public, anon, authenticated;
revoke execute on function public.confirm_purchase_receipt(uuid, uuid, jsonb) from public, anon;
revoke execute on function public.close_purchase_order(uuid, uuid, text) from public, anon;
revoke execute on function public.confirm_route_purchase(uuid, uuid, jsonb) from public, anon;
revoke execute on function public.review_purchase_order(uuid, uuid, jsonb) from public, anon;
revoke execute on function public.purchase_order_tracking(uuid) from public, anon;
grant execute on function public.confirm_purchase_receipt(uuid, uuid, jsonb) to authenticated;
grant execute on function public.close_purchase_order(uuid, uuid, text) to authenticated;
grant execute on function public.confirm_route_purchase(uuid, uuid, jsonb) to authenticated;
grant execute on function public.review_purchase_order(uuid, uuid, jsonb) to authenticated;
grant execute on function public.purchase_order_tracking(uuid) to authenticated;

notify pgrst, 'reload schema';
