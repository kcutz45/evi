-- =====================================================================
-- 21_compra_simple.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Registrar la compra de una recepción con el documento que
--            de verdad da el proveedor: factura, recibo(s) o nada; y
--            poder dejar el número para después.
--
-- POR QUÉ EXISTE: En la tienda no todos dan factura: hay quien parte la
--            compra en varios recibos y quien no da nada. Y copiar la
--            serie y el número largo de la FEL en el momento atrasa: la
--            compra se registra (y se paga si es de contado) y el número
--            se anota después, como los lotes pendientes.
--
-- REGLAS:
--   - suppliers.tax_regime: 'general' (factura con IVA), 'pequeno'
--     (factura de pequeño contribuyente) o 'sin_factura' (recibos o
--     nada). Solo 'general' trae IVA que se descuenta.
--   - supplier_invoices.doc_kind: 'factura', 'recibo' o 'sin_documento'.
--   - Número pendiente: empieza con PEND- y se completa con
--     complete_supplier_document (solo una vez, sin repetir otro).
--
-- DEPENDE DE: 01 a 20 (reemplaza confirm_supplier_invoice de 11).
-- USADO EN:   services/erp/facturaService.ts
-- =====================================================================

alter table public.suppliers drop constraint if exists suppliers_tax_regime_check;
alter table public.suppliers add constraint suppliers_tax_regime_check
  check (tax_regime in ('general', 'pequeno', 'sin_factura'));

alter table public.supplier_invoices
  add column if not exists doc_kind text not null default 'factura'
  check (doc_kind in ('factura', 'recibo', 'sin_documento'));

-- Igual que en 11_rpc_compras_inventario.sql, más "doc_kind".
-- p_payload = {"supplier_id","doc_kind"?,"fel_series","fel_number","fel_uuid"?,
--   "invoice_date","due_date"?,"receipt_ids":[...],
--   "subtotal","discount","vat","total"}   (subtotal sin IVA)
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
  v_kind     text := coalesce(p_payload->>'doc_kind', 'factura');
  v_number   text := trim(coalesce(p_payload->>'fel_number', ''));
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
  if v_kind not in ('factura', 'recibo', 'sin_documento') or v_number = '' then
    perform app.fail('DOCUMENTO_INVALIDO', 'falta el número o el tipo de documento');
  end if;
  -- Recibo o nada: no hay IVA que descontar.
  if v_kind <> 'factura' and v_vat <> 0 then
    perform app.fail('TOTALES_NO_CUADRAN', 'un recibo no lleva IVA');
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
    insert into public.supplier_invoices (id, company_id, supplier_id, doc_kind, fel_series, fel_number, fel_uuid,
                                          invoice_date, due_date, status, subtotal, discount, vat, total,
                                          idempotency_key, confirmed_at)
    values (v_id, p_company, v_supplier.id, v_kind, upper(trim(coalesce(p_payload->>'fel_series', ''))), v_number,
            nullif(trim(coalesce(p_payload->>'fel_uuid', '')), ''), v_date,
            coalesce((p_payload->>'due_date')::date, v_date + v_supplier.credit_days),
            'confirmada', v_sub, v_disc, v_vat, v_total, p_key, now());
  exception when unique_violation then
    perform app.fail('FACTURA_DUPLICADA', 'esa serie y número ya están registrados');
  end;
  insert into public.supplier_invoice_receipts (invoice_id, receipt_id) select v_id, unnest(v_receipts);

  -- Diferencia entre lo recibido y lo facturado (precio distinto, C05).
  v_diff := (v_sub - v_disc) - v_received;
  v_entry := app.post_ledger(p_company, v_date, initcap(replace(v_kind, '_', ' ')) || ' ' || v_number,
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

-- Anotar después la serie y el número de un documento que se guardó con
-- el número pendiente (PEND-…).
create or replace function public.complete_supplier_document(p_company uuid, p_invoice uuid, p_series text,
                                                             p_number text, p_uuid text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_doc    public.supplier_invoices%rowtype;
  v_number text := trim(coalesce(p_number, ''));
begin
  perform app.require_permission(p_company, 'compra.facturar');
  select * into v_doc from public.supplier_invoices
   where id = p_invoice and company_id = p_company and status = 'confirmada' for update;
  if v_doc.id is null then
    perform app.fail('DOCUMENTO_INVALIDO');
  end if;
  if v_doc.fel_number not like 'PEND-%' then
    perform app.fail('DOCUMENTO_YA_COMPLETO', v_doc.fel_number);
  end if;
  if v_number = '' or v_number like 'PEND-%' then
    perform app.fail('DOCUMENTO_INVALIDO', 'falta el número');
  end if;
  begin
    update public.supplier_invoices
       set fel_series = upper(trim(coalesce(p_series, ''))), fel_number = v_number,
           fel_uuid = nullif(trim(coalesce(p_uuid, '')), '')
     where id = p_invoice;
  exception when unique_violation then
    perform app.fail('FACTURA_DUPLICADA', 'esa serie y número ya están registrados');
  end;
  perform app.audit(p_company, 'compra.documento', 'supplier_invoices', p_invoice::text,
    jsonb_build_object('fel_series', v_doc.fel_series, 'fel_number', v_doc.fel_number),
    jsonb_build_object('fel_series', p_series, 'fel_number', v_number));
end;
$$;

revoke execute on function public.complete_supplier_document(uuid, uuid, text, text, text) from public, anon;
grant execute on function public.complete_supplier_document(uuid, uuid, text, text, text) to authenticated;

notify pgrst, 'reload schema';
