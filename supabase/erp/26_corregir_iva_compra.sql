-- =====================================================================
-- 26_corregir_iva_compra.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Corregir una factura de compra que se guardó sin IVA aunque
--            el papel sí lo traía (proveedor de régimen general).
--
-- POR QUÉ EXISTE: Sin esto, el crédito fiscal se pierde y la única salida
--            sería editar tablas a mano. Aquí la corrección queda en el
--            libro como un asiento propio y en la bitácora con su motivo.
--
-- REGLAS:
--   - Permiso config.editar (Dueño y Gerente).
--   - Solo facturas confirmadas, con IVA en cero y total mayor a cero.
--   - El proveedor tiene que estar hoy como régimen general.
--   - El total no cambia (es lo que dice el papel y lo que se debe o se
--     pagó): se separa el IVA del 12 % incluido en él.
--   - Asiento de ajuste en la fecha de la factura (el mes debe estar
--     abierto): Debe IVA crédito / Haber diferencia en compras. Así queda
--     igual que si se hubiera registrado bien desde el principio; la
--     cuenta por pagar no se toca.
--   - Motivo obligatorio. No se puede repetir: después del primer ajuste
--     el IVA ya no es cero (un reintento recibe IVA_YA_SEPARADO).
--   - El ajuste queda con document_type 'supplier_invoice_vat_fix' y
--     document_id = la factura. Cuando exista anular compras, hay que
--     revertir también estos asientos, no solo ledger_entry_id.
--
-- DEPENDE DE: 01 a 25.
-- USADO EN:   services/erp/facturaService.ts
-- =====================================================================

create or replace function public.correct_supplier_invoice_vat(p_company uuid, p_invoice uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_doc     public.supplier_invoices%rowtype;
  v_regime  text;
  v_reason  text := trim(coalesce(p_reason, ''));
  v_tasa    constant numeric := 0.12;   -- IVA de Guatemala (lib/constants.ts TASA_IVA)
  v_vat     numeric;
  v_disc    numeric;
  v_sub     numeric;
  v_entry   uuid;
begin
  perform app.require_permission(p_company, 'config.editar');
  if char_length(v_reason) < 5 then
    perform app.fail('MOTIVO_REQUERIDO', 'explicá por qué se corrige');
  end if;

  select * into v_doc from public.supplier_invoices
   where id = p_invoice and company_id = p_company for update;
  if v_doc.id is null or v_doc.status <> 'confirmada' or v_doc.doc_kind <> 'factura' then
    perform app.fail('DOCUMENTO_INVALIDO', 'solo facturas confirmadas');
  end if;
  if v_doc.vat <> 0 or v_doc.total <= 0 then
    perform app.fail('IVA_YA_SEPARADO', v_doc.fel_number);
  end if;
  select tax_regime into v_regime from public.suppliers where id = v_doc.supplier_id and company_id = p_company;
  if v_regime is distinct from 'general' then
    perform app.fail('PROVEEDOR_SIN_IVA', coalesce(v_regime, '?'));
  end if;

  -- Igual que lib/facturas.ts (montosCompra): IVA incluido en el total.
  v_vat  := round(v_doc.total - v_doc.total / (1 + v_tasa), 2);
  v_disc := round(v_doc.discount / (1 + v_tasa), 2);
  v_sub  := v_doc.total - v_vat + v_disc;
  if v_vat <= 0 then
    perform app.fail('IVA_NO_APLICA', v_doc.total::text);
  end if;

  v_entry := app.post_ledger(p_company, v_doc.invoice_date,
    'Corrección de IVA ' || trim(both '-' from v_doc.fel_series || '-' || v_doc.fel_number) || ' — ' || v_reason,
    'supplier_invoice_vat_fix', v_doc.id, jsonb_build_array(
      jsonb_build_object('account', 'iva_credito', 'debit', v_vat, 'supplier_id', v_doc.supplier_id),
      jsonb_build_object('account', 'diferencia_compras', 'credit', v_vat, 'supplier_id', v_doc.supplier_id)));

  update public.supplier_invoices set subtotal = v_sub, discount = v_disc, vat = v_vat where id = v_doc.id;

  perform app.audit(p_company, 'compra.corregir_iva', 'supplier_invoices', v_doc.id::text,
    jsonb_build_object('subtotal', v_doc.subtotal, 'discount', v_doc.discount, 'vat', v_doc.vat),
    jsonb_build_object('subtotal', v_sub, 'discount', v_disc, 'vat', v_vat, 'ledger_entry_id', v_entry),
    v_reason);
  return jsonb_build_object('subtotal', v_sub, 'discount', v_disc, 'vat', v_vat, 'total', v_doc.total);
end;
$$;

revoke execute on function public.correct_supplier_invoice_vat(uuid, uuid, text) from public, anon;
grant execute on function public.correct_supplier_invoice_vat(uuid, uuid, text) to authenticated;

notify pgrst, 'reload schema';
