-- =====================================================================
-- 64_nota_credito_pendiente.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Dar seguimiento a la nota de crédito que el proveedor debe por
--            un faltante: cuáles faltan, hasta cuándo, y registrar su número.
--
-- POR QUÉ EXISTE: La nota casi nunca llega el mismo día. Sin recordatorio se
--            pasa el plazo y el descuento queda sin respaldo
--            (docs/ESTUDIO_FALTANTES_POR_RUBRO.md, paso 2).
--
-- REGLAS:
--   - Solo descuentos y reembolsos de compras con factura. Una pérdida, un
--     recibo o una compra sin documento no llevan nota.
--   - El plazo mostrado es de dos meses desde la fecha de la factura. Es una
--     referencia para avisar: no bloquea nada. Confírmelo con su contador.
--   - Ver: Dueño, pago.registrar o compra.anular. Registrar: compra.anular.
--   - No mueve deuda, saldo, caja ni libro: solo guarda el documento.
--   - Un número ya guardado se puede corregir; queda en auditoría.
--   - Re-ejecutable. No cambia los faltantes ya registrados.
--
-- DEPENDE DE: 61_faltantes_proveedor.sql.
-- PROBADO EN: tests/nota_credito_pendiente.mjs
-- USADO EN:   services/erp/notaCreditoService.ts
-- =====================================================================

-- El proveedor avisó que no la dará: deja de recordarse, pero se puede registrar.
alter table public.purchase_shortages
  add column if not exists note_declined boolean not null default false;

-- =====================================================================
create or replace function public.pending_credit_notes(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not (app.is_company_owner(p_company) or app.has_permission(p_company, 'pago.registrar')
          or app.has_permission(p_company, 'compra.anular')) then
    perform app.fail('SIN_PERMISO', 'compra.anular');
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', s.id, 'proveedor_id', o.supplier_id, 'proveedor', p.name, 'pedido', o.number, 'monto', s.amount,
             'factura', nullif(concat_ws('-', i.fel_series, i.fel_number), ''),
             'limite', (i.invoice_date + interval '2 months')::date, 'no_la_dara', s.note_declined)
           order by i.invoice_date, s.created_at, s.id)
      from public.purchase_shortages s
      join public.purchase_orders o on o.id = s.order_id
      join public.suppliers p on p.id = o.supplier_id
      join public.supplier_invoices i on i.id = s.invoice_id
     where s.company_id = p_company and s.status = 'confirmada' and s.how in ('descuento', 'dinero')
       and i.doc_kind = 'factura' and s.fel_number is null), '[]'::jsonb);
end;
$$;

-- =====================================================================
-- p_payload: {"fel_series"?, "fel_number"} o {"declined": true}
create or replace function public.set_shortage_credit_note(p_company uuid, p_shortage uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_series   text := nullif(upper(trim(coalesce(p_payload->>'fel_series', ''))), '');
  v_number   text := nullif(trim(coalesce(p_payload->>'fel_number', '')), '');
  v_declined boolean := coalesce(p_payload->'declined' = 'true'::jsonb, false);
  v_s        public.purchase_shortages%rowtype;
begin
  perform app.require_permission(p_company, 'compra.anular');
  select * into v_s from public.purchase_shortages where id = p_shortage and company_id = p_company for update;
  if v_s.id is null then
    perform app.fail('FALTANTE_INVALIDO');
  end if;
  if v_s.status = 'anulada' then
    perform app.fail('FALTANTE_YA_DESHECHO');
  end if;
  if v_s.how not in ('descuento', 'dinero')
     or not exists (select 1 from public.supplier_invoices where id = v_s.invoice_id and doc_kind = 'factura') then
    perform app.fail('NOTA_NO_APLICA');
  end if;

  if v_declined then
    -- No borra un número ya registrado.
    if v_s.fel_number is not null then
      perform app.fail('NOTA_YA_REGISTRADA');
    end if;
    update public.purchase_shortages set note_declined = true where id = v_s.id;
  else
    if v_number is null then
      perform app.fail('NOTA_SIN_NUMERO');
    end if;
    if char_length(coalesce(v_series, '')) > 40 or char_length(v_number) > 60 then
      perform app.fail('DOCUMENTO_INVALIDO', 'número de nota muy largo');
    end if;
    update public.purchase_shortages set fel_series = v_series, fel_number = v_number, note_declined = false where id = v_s.id;
    update public.supplier_credit_notes set fel_series = v_series, fel_number = v_number where id = v_s.credit_note_id;
  end if;
  perform app.audit(p_company, 'compra.nota_credito', 'purchase_shortages', v_s.id::text,
    jsonb_build_object('serie', v_s.fel_series, 'numero', v_s.fel_number, 'no_la_dara', v_s.note_declined),
    jsonb_build_object('serie', v_series, 'numero', v_number, 'no_la_dara', v_declined));
  return v_s.id;
end;
$$;

revoke execute on function public.pending_credit_notes(uuid) from public, anon;
revoke execute on function public.set_shortage_credit_note(uuid, uuid, jsonb) from public, anon;
grant execute on function public.pending_credit_notes(uuid) to authenticated;
grant execute on function public.set_shortage_credit_note(uuid, uuid, jsonb) to authenticated;

notify pgrst, 'reload schema';
