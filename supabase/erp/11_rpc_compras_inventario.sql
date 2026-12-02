-- =====================================================================
-- 11_rpc_compras_inventario.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: RPC de compras (recepción, factura del proveedor), pagos y
--            cobros, documentos de inventario (inicial, ajuste, merma,
--            traslado), autorizaciones y administración del Dueño
--            (límites, miembros, cierre de mes).
--
-- POR QUÉ EXISTE: docs/ERP_ESTUDIO.md §3.1, §3.6, §4.3, §4.4, §4.8.
--
-- DEPENDE DE: 01 a 10.
-- USADO EN:   src/services (fases 2-3), pruebas.
-- =====================================================================

create or replace function app.ensure_lot(p_company uuid, p_variant uuid, p_code text, p_expiry date,
                                          p_registry text default null)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_id     uuid;
  v_expiry date;
begin
  if p_code is null or trim(p_code) = '' then
    return null;
  end if;
  insert into public.lots (company_id, variant_id, code, expiry_date, sanitary_registry)
  values (p_company, p_variant, trim(p_code), p_expiry, p_registry)
  on conflict (variant_id, code) do nothing;
  select id, expiry_date into v_id, v_expiry from public.lots
   where variant_id = p_variant and code = trim(p_code) and company_id = p_company;
  if v_id is null then
    perform app.fail('LOTE_INVALIDO', p_code);
  end if;
  if p_expiry is not null and v_expiry is distinct from p_expiry then
    perform app.fail('LOTE_FECHA_DISTINTA', p_code);
  end if;
  return v_id;
end;
$$;

-- Lote de una línea: por id (validado) o por código + vencimiento.
create or replace function app.line_lot(p_company uuid, p_variant uuid, l jsonb)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_lot uuid := (l->>'lot_id')::uuid;
begin
  if v_lot is not null then
    if not exists (select 1 from public.lots where id = v_lot and variant_id = p_variant and company_id = p_company) then
      perform app.fail('LOTE_INVALIDO');
    end if;
    return v_lot;
  end if;
  v_lot := app.ensure_lot(p_company, p_variant, l->>'lot_code', (l->>'expiry_date')::date, l->>'sanitary_registry');
  if v_lot is null and app.variant_controls_expiry(p_company, p_variant) then
    perform app.fail('LOTE_REQUERIDO', 'anotá lote y vencimiento');
  end if;
  if (l->>'expiry_date')::date < app.gt_today() then
    perform app.fail('LOTE_VENCIDO', l->>'lot_code');
  end if;
  return v_lot;
end;
$$;

-- Contrapartida del inventario según el documento.
create or replace function app.inventory_counter_key(p_kind text)
returns text language sql immutable set search_path = '' as $$
  select case p_kind when 'inicial' then 'patrimonio_inicial'
                     when 'merma' then 'perdidas_inventario'
                     else 'ajustes_inventario' end;
$$;

create or replace function app.assert_variant(p_company uuid, p_variant uuid)
returns void language plpgsql stable set search_path = '' as $$
begin
  if not exists (select 1 from public.product_variants where id = p_variant and company_id = p_company) then
    perform app.fail('PRODUCTO_INVALIDO', coalesce(p_variant::text, 'null'));
  end if;
end;
$$;

-- =====================================================================
-- Recepción de compra
-- p_payload = {"supplier_id","location_id","order_id"?,
--   "lines":[{"presentation_id","variant_id","quantity","unit_cost",
--             "lot_code"?,"expiry_date"?,"is_bonus"?,"order_line_id"?}]}
-- =====================================================================
create or replace function public.confirm_purchase_receipt(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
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
  perform app.require_permission(p_company, 'compra.recibir');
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

-- =====================================================================
-- Factura del proveedor
-- p_payload = {"supplier_id","fel_series","fel_number","fel_uuid"?,
--   "invoice_date","due_date"?,"receipt_ids":[...],
--   "subtotal","discount","vat","total"}   (subtotal sin IVA)
-- =====================================================================
create or replace function public.confirm_supplier_invoice(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_id       uuid := gen_random_uuid();
  v_supplier public.suppliers%rowtype;
  v_receipts uuid[] := array(select (jsonb_array_elements_text(coalesce(p_payload->'receipt_ids', '[]'::jsonb)))::uuid);
  v_sub      numeric := round((p_payload->>'subtotal')::numeric, 2);
  v_disc     numeric := round(coalesce((p_payload->>'discount')::numeric, 0), 2);
  v_vat      numeric := round(coalesce((p_payload->>'vat')::numeric, 0), 2);
  v_total    numeric := round((p_payload->>'total')::numeric, 2);
  v_date     date := (p_payload->>'invoice_date')::date;
  v_received numeric;
  v_diff     numeric;
  v_entry    uuid;
begin
  perform app.require_permission(p_company, 'compra.facturar');
  v_existing := app.idem_begin(p_company, p_key, 'supplier_invoice', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  select * into v_supplier from public.suppliers where id = (p_payload->>'supplier_id')::uuid and company_id = p_company;
  if v_supplier.id is null then
    perform app.fail('PROVEEDOR_INVALIDO');
  end if;
  if v_total is null or v_sub is null or v_date is null or v_total <> v_sub - v_disc + v_vat then
    perform app.fail('TOTALES_NO_CUADRAN', 'subtotal − descuento + IVA debe ser el total');
  end if;
  if cardinality(v_receipts) = 0 then
    perform app.fail('FACTURA_SIN_RECEPCION', 'los servicios se registran como gasto');
  end if;
  if (select count(*) from public.purchase_receipts
       where id = any (v_receipts) and company_id = p_company and supplier_id = v_supplier.id
         and status = 'confirmada') <> cardinality(v_receipts) then
    perform app.fail('RECEPCION_INVALIDA');
  end if;
  if exists (select 1 from public.supplier_invoice_receipts ir join public.supplier_invoices i on i.id = ir.invoice_id
              where ir.receipt_id = any (v_receipts) and i.status <> 'anulada') then
    perform app.fail('RECEPCION_YA_FACTURADA');
  end if;
  select coalesce(sum(round(quantity * unit_cost, 2)), 0) into v_received
    from public.purchase_receipt_lines where receipt_id = any (v_receipts);

  begin
    insert into public.supplier_invoices (id, company_id, supplier_id, fel_series, fel_number, fel_uuid,
                                          invoice_date, due_date, status, subtotal, discount, vat, total,
                                          idempotency_key, confirmed_at)
    values (v_id, p_company, v_supplier.id, upper(trim(p_payload->>'fel_series')), trim(p_payload->>'fel_number'),
            p_payload->>'fel_uuid', v_date,
            coalesce((p_payload->>'due_date')::date, v_date + v_supplier.credit_days),
            'confirmada', v_sub, v_disc, v_vat, v_total, p_key, now());
  exception when unique_violation then
    perform app.fail('FACTURA_DUPLICADA', 'esa serie y número ya están registrados');
  end;
  insert into public.supplier_invoice_receipts (invoice_id, receipt_id) select v_id, unnest(v_receipts);

  -- Diferencia entre lo recibido y lo facturado (precio distinto, C05).
  v_diff := (v_sub - v_disc) - v_received;
  v_entry := app.post_ledger(p_company, v_date, 'Factura ' || (p_payload->>'fel_series') || '-' || (p_payload->>'fel_number'),
    'supplier_invoice', v_id, jsonb_build_array(
      jsonb_build_object('account', 'recepciones_por_facturar', 'debit', v_received, 'supplier_id', v_supplier.id),
      jsonb_build_object('account', 'diferencia_compras', 'debit', greatest(v_diff, 0), 'credit', greatest(-v_diff, 0)),
      jsonb_build_object('account', 'iva_credito', 'debit', v_vat),
      jsonb_build_object('account', 'cxp', 'credit', v_total, 'supplier_id', v_supplier.id)));
  update public.supplier_invoices set ledger_entry_id = v_entry where id = v_id;
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'compra.facturar', 'supplier_invoices', v_id::text, null, p_payload);
  return v_id;
end;
$$;

-- =====================================================================
-- Pagos y cobros (fuera de la venta): abonos de clientes y pagos a
-- proveedores, repartidos entre documentos.
-- p_payload = {"direction":"entrante"|"saliente","customer_id"|"supplier_id",
--   "money_account_id","method","reference"?,"amount","payment_date"?,
--   "cash_session_id"?,"allocations":[{"document_id","amount"}],
--   "approvals"?:{"pago_proveedor":uuid}}
-- =====================================================================
create or replace function app.allocate_payment(p_company uuid, p_payment uuid, p_in boolean, p_party uuid,
                                                p_allocations jsonb)
returns numeric language plpgsql set search_path = '' as $$
declare
  a      jsonb;
  v_doc  uuid;
  v_amt  numeric;
  v_open numeric;
  v_sum  numeric := 0;
begin
  for a in select value from jsonb_array_elements(coalesce(p_allocations, '[]'::jsonb)) loop
    v_doc := (a->>'document_id')::uuid;
    v_amt := round((a->>'amount')::numeric, 2);
    if p_in then
      select total - amount_paid into v_open from public.sales
       where id = v_doc and company_id = p_company and customer_id = p_party and status = 'confirmada' for update;
    else
      select total - amount_paid into v_open from public.supplier_invoices
       where id = v_doc and company_id = p_company and supplier_id = p_party and status = 'confirmada' for update;
    end if;
    if v_open is null or v_amt is null or v_amt <= 0 or v_amt > v_open then
      perform app.fail('ABONO_INVALIDO', 'documento ajeno o abono mayor al saldo');
    end if;
    if p_in then
      insert into public.payment_allocations (payment_id, sale_id, amount) values (p_payment, v_doc, v_amt);
      update public.sales set amount_paid = amount_paid + v_amt,
             payment_status = case when amount_paid + v_amt = total then 'pagada' else 'parcial' end
       where id = v_doc;
    else
      insert into public.payment_allocations (payment_id, supplier_invoice_id, amount) values (p_payment, v_doc, v_amt);
      update public.supplier_invoices set amount_paid = amount_paid + v_amt,
             payment_status = case when amount_paid + v_amt = total then 'pagada' else 'parcial' end
       where id = v_doc;
    end if;
    v_sum := v_sum + v_amt;
  end loop;
  return v_sum;
end;
$$;

create or replace function public.register_payment(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_id       uuid := gen_random_uuid();
  v_in       boolean := p_payload->>'direction' = 'entrante';
  v_party    uuid := coalesce((p_payload->>'customer_id')::uuid, (p_payload->>'supplier_id')::uuid);
  v_money    uuid := (p_payload->>'money_account_id')::uuid;
  v_amount   numeric := round((p_payload->>'amount')::numeric, 2);
  v_date     date := coalesce((p_payload->>'payment_date')::date, app.gt_today());
  v_session  uuid := (p_payload->>'cash_session_id')::uuid;
  v_alloc    numeric;
  v_entry    uuid;
  v_party_key text;
begin
  if p_payload->>'direction' not in ('entrante', 'saliente') or v_amount is null or v_amount <= 0 then
    perform app.fail('PAGO_INVALIDO');
  end if;
  perform app.require_permission(p_company, case when v_in then 'cobro.registrar' else 'pago.registrar' end);
  v_existing := app.idem_begin(p_company, p_key, 'payment', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  if v_in and not exists (select 1 from public.customers where id = v_party and company_id = p_company) then
    perform app.fail('CLIENTE_INVALIDO');
  elsif not v_in and not exists (select 1 from public.suppliers where id = v_party and company_id = p_company) then
    perform app.fail('PROVEEDOR_INVALIDO');
  end if;
  if v_session is not null then
    perform app.open_session(p_company, v_session);
  end if;
  if not v_in and not app.within_limit(p_company, 'pago_proveedor', v_amount, null) then
    perform app.assert_approved(p_company, (p_payload->'approvals'->>'pago_proveedor')::uuid, 'pago_proveedor',
                                p_key, p_payload - 'approvals', v_amount);
  end if;
  v_party_key := case when v_in then 'customer_id' else 'supplier_id' end;
  begin
    insert into public.payments (id, company_id, direction, customer_id, supplier_id, money_account_id,
                                 cash_session_id, method, reference, amount, payment_date, idempotency_key)
    values (v_id, p_company, p_payload->>'direction', case when v_in then v_party end, case when v_in then null else v_party end,
            v_money, v_session, coalesce(p_payload->>'method', 'efectivo'), p_payload->>'reference', v_amount, v_date, p_key);
  exception when unique_violation then
    perform app.fail('BOLETA_DUPLICADA', 'esa referencia ya se registró en esa cuenta');
  end;
  v_alloc := app.allocate_payment(p_company, v_id, v_in, v_party, p_payload->'allocations');
  if v_alloc > v_amount then
    perform app.fail('ABONOS_MAYORES_AL_PAGO');
  end if;
  v_entry := app.post_ledger(p_company, v_date, case when v_in then 'Cobro' else 'Pago a proveedor' end,
    'payment', v_id, jsonb_build_array(
      jsonb_build_object('account_id', app.money_ledger_account(p_company, v_money), 'money_account_id', v_money,
                         'debit', case when v_in then v_amount else 0 end,
                         'credit', case when v_in then 0 else v_amount end),
      jsonb_build_object('account', case when v_in then 'cxc' else 'cxp' end, v_party_key, v_party,
                         'debit', case when v_in then 0 else v_amount end,
                         'credit', case when v_in then v_amount else 0 end)));
  update public.payments set amount_allocated = v_alloc, ledger_entry_id = v_entry,
         approval_id = (p_payload->'approvals'->>'pago_proveedor')::uuid
   where id = v_id;
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, case when v_in then 'cobro.registrar' else 'pago.registrar' end,
                    'payments', v_id::text, null, p_payload);
  return v_id;
end;
$$;

-- =====================================================================
-- Documentos de inventario
-- p_payload = {"kind":"inicial"|"ajuste"|"merma"|"traslado",
--   "location_id", "to_location_id"? (traslado), "reason",
--   "lines":[{"variant_id","quantity","lot_id"?|"lot_code"+"expiry_date",
--             "unit_cost"? (inicial / ajuste de entrada),
--             "direction"? ("entrada"|"salida", solo ajuste)}],
--   "approvals"?:{"merma":uuid}}
-- =====================================================================
create or replace function public.confirm_inventory_document(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_id       uuid := gen_random_uuid();
  v_kind     text := p_payload->>'kind';
  v_loc      uuid := (p_payload->>'location_id')::uuid;
  v_to       uuid := (p_payload->>'to_location_id')::uuid;
  v_adjust   uuid;
  l          jsonb;
  v_variant  uuid;
  v_lot      uuid;
  v_qty      numeric;
  v_cost     numeric;
  v_line     uuid;
  v_in       numeric := 0;
  v_out      numeric := 0;
begin
  if v_kind not in ('inicial', 'ajuste', 'merma', 'traslado') then
    perform app.fail('DOCUMENTO_INVALIDO', coalesce(v_kind, 'null'));
  end if;
  perform app.require_permission(p_company, case v_kind when 'inicial' then 'inventario.inicial'
                                                       when 'traslado' then 'inventario.trasladar'
                                                       else 'inventario.ajustar' end);
  v_existing := app.idem_begin(p_company, p_key, 'inventory_' || v_kind, p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  perform app.assert_period_open(p_company, app.gt_today());
  if not app.is_valued(app.location_kind(p_company, v_loc))
     or (v_kind = 'traslado' and not app.is_valued(app.location_kind(p_company, v_to))) then
    perform app.fail('UBICACION_INVALIDA');
  end if;
  if jsonb_array_length(coalesce(p_payload->'lines', '[]'::jsonb)) = 0 then
    perform app.fail('DOCUMENTO_VACIO');
  end if;
  if v_kind <> 'inicial' and coalesce(trim(p_payload->>'reason'), '') = '' then
    perform app.fail('MOTIVO_REQUERIDO');
  end if;
  v_adjust := app.system_location(p_company, case v_kind when 'merma' then 'perdidas' else 'ajuste' end);
  insert into public.inventory_documents (id, company_id, kind, from_location_id, to_location_id, reason, idempotency_key)
  values (v_id, p_company, v_kind, v_loc, v_to, p_payload->>'reason', p_key);

  for l in select value from jsonb_array_elements(coalesce(p_payload->'lines', '[]'::jsonb)) loop
    v_variant := (l->>'variant_id')::uuid;
    v_qty := (l->>'quantity')::numeric;
    perform app.assert_variant(p_company, v_variant);
    if v_qty is null or v_qty <= 0 then
      perform app.fail('LINEA_INVALIDA');
    end if;
    v_lot := case when v_kind in ('inicial', 'ajuste') and coalesce(l->>'direction', 'entrada') = 'entrada'
                    then app.line_lot(p_company, v_variant, l)
                  else (l->>'lot_id')::uuid end;
    v_cost := coalesce((l->>'unit_cost')::numeric,
                       (select avg_cost from public.variant_costs where company_id = p_company and variant_id = v_variant), 0);
    insert into public.inventory_document_lines (document_id, variant_id, lot_id, quantity, unit_cost)
    values (v_id, v_variant, v_lot, v_qty, case when v_kind = 'inicial' then v_cost end)
    returning id into v_line;

    if v_kind = 'traslado' then
      perform app.issue_stock(p_company, v_variant, v_lot, v_loc, v_to, v_qty, 'inventory', v_id, v_line);
    elsif v_kind = 'inicial' or (v_kind = 'ajuste' and coalesce(l->>'direction', 'entrada') = 'entrada') then
      perform app.post_stock_move(p_company, v_variant, v_lot, v_adjust, v_loc, v_qty, v_cost, 'inventory', v_id, v_line);
      v_in := v_in + round(v_qty * v_cost, 2);
    else
      v_out := v_out + app.issue_stock(p_company, v_variant, v_lot, v_loc, v_adjust, v_qty, 'inventory', v_id, v_line);
    end if;
  end loop;
  v_out := round(v_out, 2);

  if v_kind in ('merma', 'ajuste') and not app.within_limit(p_company, 'merma', v_in + v_out, null) then
    perform app.assert_approved(p_company, (p_payload->'approvals'->>'merma')::uuid, 'merma', p_key,
                                p_payload - 'approvals', v_in + v_out);
  end if;
  -- Entradas y salidas en partidas separadas (cada partida es debe O haber).
  perform app.post_ledger(p_company, app.gt_today(), 'Inventario: ' || v_kind, 'inventory', v_id, jsonb_build_array(
    jsonb_build_object('account', 'inventario', 'debit', v_in),
    jsonb_build_object('account', 'inventario', 'credit', v_out),
    jsonb_build_object('account', app.inventory_counter_key(v_kind), 'debit', v_out),
    jsonb_build_object('account', app.inventory_counter_key(v_kind), 'credit', v_in)));
  update public.inventory_documents
     set status = 'confirmado', confirmed_by = auth.uid(), confirmed_at = now(),
         number = app.next_number(p_company, case v_kind when 'inicial' then 'II' when 'ajuste' then 'AJ'
                                                        when 'merma' then 'ME' else 'TR' end),
         approval_id = (p_payload->'approvals'->>'merma')::uuid
   where id = v_id;
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'inventario.' || v_kind, 'inventory_documents', v_id::text, null, p_payload);
  return v_id;
end;
$$;

-- =====================================================================
-- Autorizaciones
-- =====================================================================
create or replace function public.request_approval(
  p_company uuid, p_kind text, p_document_type text, p_document_id uuid, p_payload jsonb,
  p_amount numeric default null, p_percent numeric default null, p_reason text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id   uuid;
  v_core jsonb := coalesce(p_payload, '{}'::jsonb) - 'approvals';
begin
  if auth.uid() is null or not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO');
  end if;
  insert into public.approval_requests (company_id, kind, document_type, document_id, amount, percent,
                                        payload, payload_hash, reason)
  values (p_company, p_kind, p_document_type, p_document_id, p_amount, p_percent, v_core,
          app.payload_hash(v_core), p_reason)
  returning id into v_id;
  perform app.audit(p_company, 'autorizacion.pedir', 'approval_requests', v_id::text, null,
                    jsonb_build_object('kind', p_kind, 'amount', p_amount, 'percent', p_percent));
  return v_id;
end;
$$;

-- Quien pide no aprueba (salvo el Dueño, que queda marcado).
create or replace function public.decide_approval(p_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_row  public.approval_requests%rowtype;
  v_self boolean;
begin
  select * into v_row from public.approval_requests where id = p_id for update;
  if v_row.id is null or v_row.status <> 'pendiente' then
    perform app.fail('AUTORIZACION_NO_PENDIENTE');
  end if;
  perform app.require_permission(v_row.company_id, 'autorizacion.decidir');
  v_self := v_row.requested_by = auth.uid();
  if v_self and not app.is_owner() then
    perform app.fail('NO_PUEDE_AUTORIZARSE');
  end if;
  if p_approve and not app.within_limit(v_row.company_id, v_row.kind, v_row.amount, v_row.percent) then
    perform app.fail('FUERA_DE_TU_LIMITE', 'esta autorización le toca al Dueño');
  end if;
  update public.approval_requests
     set status = case when p_approve then 'aprobada' else 'rechazada' end,
         decided_by = auth.uid(), decided_at = now(), decision_note = p_note, self_approved = v_self
   where id = p_id;
  perform app.audit(v_row.company_id, 'autorizacion.decidir', 'approval_requests', p_id::text,
                    jsonb_build_object('status', 'pendiente'),
                    jsonb_build_object('status', case when p_approve then 'aprobada' else 'rechazada' end), p_note);
end;
$$;

-- =====================================================================
-- Administración del Dueño (§3.1 punto 5: nunca se delega)
-- =====================================================================
create or replace function app.require_owner()
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not app.is_owner() then
    perform app.fail('SOLO_DUENO');
  end if;
end;
$$;

create or replace function public.set_role_limit(p_company uuid, p_role text, p_key text, p_value numeric, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_old numeric;
begin
  perform app.require_owner();
  if coalesce(trim(p_reason), '') = '' then
    perform app.fail('MOTIVO_REQUERIDO');
  end if;
  select value into v_old from public.role_limits where company_id = p_company and role_code = p_role and limit_key = p_key;
  insert into public.role_limits (company_id, role_code, limit_key, value)
  values (p_company, p_role, p_key, p_value)
  on conflict (company_id, role_code, limit_key)
  do update set value = excluded.value, updated_by = auth.uid(), updated_at = now();
  perform app.audit(p_company, 'limite.cambiar', 'role_limits', p_role || '.' || p_key,
                    jsonb_build_object('valor', v_old), jsonb_build_object('valor', p_value), p_reason);
end;
$$;

create or replace function public.set_member(p_company uuid, p_user uuid, p_role text, p_active boolean,
                                             p_valid_until timestamptz default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_owner();
  insert into public.company_members (company_id, user_id, role_code, active, valid_until)
  values (p_company, p_user, p_role, p_active, p_valid_until)
  on conflict (company_id, user_id, role_code)
  do update set active = excluded.active, valid_until = excluded.valid_until;
  perform app.audit(p_company, 'miembro.cambiar', 'company_members', p_user::text, null,
                    jsonb_build_object('rol', p_role, 'activo', p_active, 'hasta', p_valid_until));
end;
$$;

create or replace function public.close_period(p_company uuid, p_year smallint, p_month smallint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_owner();
  insert into public.periods (company_id, year, month, status, closed_by, closed_at)
  values (p_company, p_year, p_month, 'cerrado', auth.uid(), now())
  on conflict (company_id, year, month)
  do update set status = 'cerrado', closed_by = auth.uid(), closed_at = now();
  perform app.audit(p_company, 'periodo.cerrar', 'periods', p_year || '-' || p_month);
end;
$$;
