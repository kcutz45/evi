-- =====================================================================
-- 28_anular_entrega.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Anular una entrega de mercadería (recepción) que no llegó o
--            se anotó por error, sola o junto con su compra.
--
-- POR QUÉ EXISTE: Con la 27, anular una compra deja la mercadería en
--            bodega y la entrega vuelve a pedir su papel. Eso está bien si
--            la compra se registró mal, pero si la entrega nunca debió
--            existir, el aviso pedía para siempre un papel que no existe.
--
-- REGLAS:
--   - Permiso compra.anular (27). Motivo obligatorio (mínimo 5 letras).
--   - Solo entregas confirmadas y sin compra vigente: primero se anula la
--     compra (o se usa void_purchase con p_keep_goods = false).
--   - La mercadería vuelve a Proveedores al MISMO costo con que entró:
--     se consume la capa de costo de esa entrega (no la más vieja) y se
--     quita ese valor del promedio. Si la capa ya se gastó (se vendió o
--     se movió), no se puede (ENTREGA_YA_USADA): eso es una devolución.
--   - Libro: el espejo exacto del asiento de la recepción, con fecha de
--     hoy (como el Kardex, que se mueve hoy); el mes de hoy debe estar
--     abierto.
--   - Un trigger en supplier_invoice_receipts revisa, con bloqueo, que la
--     entrega siga confirmada: así no se registra una compra sobre una
--     entrega que se está anulando al mismo tiempo.
--   - Las órdenes de compra vuelven a esperar lo que se había recibido.
--   - supplier_invoices.voided_by: quién anuló la compra (para la lista).
--   - void_purchase reemplaza a void_supplier_invoice para la app: anula
--     la compra y, si la mercadería no se queda, también sus entregas,
--     todo o nada.
--
-- DEPENDE DE: 01 a 27.
-- USADO EN:   services/erp/facturaService.ts, services/erp/compraService.ts
-- =====================================================================

alter table public.supplier_invoices add column if not exists voided_by uuid;

-- Saca del inventario exactamente lo que metió un movimiento de entrada,
-- al costo con que entró: consume SU capa (no la más vieja) y quita ese
-- valor del promedio. Si la capa ya se gastó, esa mercadería se vendió o
-- se movió: eso es una devolución, no una anulación.
create or replace function app.undo_stock_in(p_company uuid, m public.stock_moves, p_doc_type text, p_label text)
returns void language plpgsql set search_path = '' as $$
declare
  v_layer public.cost_layers%rowtype;
  v_vc    public.variant_costs%rowtype;
begin
  -- Mismo orden de bloqueo que cost_in/cost_out (costo de la variante y
  -- después la capa): una venta a la vez no se tranca con esto.
  v_vc := app.lock_variant_cost(p_company, m.variant_id);
  select * into v_layer from public.cost_layers
   where company_id = p_company and source_move_id = m.id for update;
  if v_layer.id is null or v_layer.qty_remaining < m.quantity then
    perform app.fail('ENTREGA_YA_USADA', p_label);
  end if;
  -- La capa puede seguir entera aunque la mercadería se haya trasladado.
  if coalesce((select quantity from public.stock_levels
                where company_id = p_company and variant_id = m.variant_id and location_id = m.to_location_id
                  and lot_id is not distinct from m.lot_id), 0) < m.quantity then
    perform app.fail('ENTREGA_YA_USADA', p_label);
  end if;
  update public.cost_layers set qty_remaining = qty_remaining - m.quantity where id = v_layer.id;
  update public.variant_costs
     set avg_cost = case when v_vc.qty_on_hand - m.quantity > 0
                         then greatest(round((v_vc.qty_on_hand * v_vc.avg_cost - m.quantity * m.unit_cost)
                                             / (v_vc.qty_on_hand - m.quantity), 4), 0)
                         else avg_cost end,
         qty_on_hand = qty_on_hand - m.quantity, updated_at = now()
   where company_id = p_company and variant_id = m.variant_id;
  perform app.bump_stock(p_company, m.variant_id, m.to_location_id, m.lot_id, -m.quantity);
  perform app.bump_stock(p_company, m.variant_id, m.from_location_id, m.lot_id, m.quantity);
  insert into public.stock_moves (company_id, variant_id, lot_id, from_location_id, to_location_id,
                                  quantity, unit_cost, document_type, document_id, document_line_id)
  values (p_company, m.variant_id, m.lot_id, m.to_location_id, m.from_location_id,
          m.quantity, m.unit_cost, p_doc_type, m.document_id, m.document_line_id);
end;
$$;

create or replace function app.void_receipt(p_company uuid, p_receipt uuid, p_reason text)
returns void language plpgsql set search_path = '' as $$
declare
  v_rec    public.purchase_receipts%rowtype;
  m        public.stock_moves%rowtype;
  v_entry  uuid;
begin
  select * into v_rec from public.purchase_receipts
   where id = p_receipt and company_id = p_company for update;
  if v_rec.id is null then
    perform app.fail('RECEPCION_INVALIDA');
  end if;
  if v_rec.status = 'anulada' then
    perform app.fail('ENTREGA_YA_ANULADA', v_rec.number);
  end if;
  if v_rec.status <> 'confirmada' then
    perform app.fail('RECEPCION_INVALIDA', v_rec.status);
  end if;
  if exists (select 1 from public.supplier_invoice_receipts ir
               join public.supplier_invoices i on i.id = ir.invoice_id
              where ir.receipt_id = v_rec.id and i.status <> 'anulada') then
    perform app.fail('ENTREGA_CON_COMPRA', v_rec.number);
  end if;

  -- Orden fijo (variante, lote): dos anulaciones a la vez no se trancan.
  for m in
    select * from public.stock_moves
     where company_id = p_company and document_type = 'receipt' and document_id = v_rec.id
     order by variant_id, lot_id nulls first, id
  loop
    perform app.undo_stock_in(p_company, m, 'receipt_void', v_rec.number);
  end loop;

  -- Sale al mismo costo con que entró: el asiento es el espejo exacto del
  -- de la recepción, hoy (igual que el Kardex, que se mueve hoy).
  select e.id into v_entry from public.ledger_entries e
   where e.company_id = p_company and e.document_type = 'receipt' and e.document_id = v_rec.id
     and e.reverses_id is null
     and not exists (select 1 from public.ledger_entries r where r.reverses_id = e.id);
  if v_entry is not null then
    perform app.reverse_entry_on(v_entry, app.gt_today(), 'Anulación de la entrega ' || v_rec.number || ' — ' || p_reason);
  end if;

  update public.purchase_order_lines ol set qty_received = ol.qty_received - rl.quantity
    from public.purchase_receipt_lines rl
   where rl.receipt_id = v_rec.id and rl.order_line_id = ol.id;

  update public.purchase_receipts
     set status = 'anulada', voided_by = auth.uid(), voided_at = now(), void_reason = p_reason
   where id = v_rec.id;
  perform app.audit(p_company, 'compra.anular_entrega', 'purchase_receipts', v_rec.id::text,
    jsonb_build_object('status', 'confirmada'), jsonb_build_object('status', 'anulada'), p_reason);
end;
$$;

-- Carrera con confirm_supplier_invoice (11/21): esa función lee la entrega
-- sin bloquearla. Este trigger la bloquea (FOR SHARE choca con el FOR
-- UPDATE de void_receipt) y revisa que siga confirmada al ligarla.
create or replace function app.check_receipt_link()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_status text;
begin
  select status into v_status from public.purchase_receipts where id = new.receipt_id for share;
  if v_status is distinct from 'confirmada' then
    perform app.fail('RECEPCION_INVALIDA', 'la entrega ya no está confirmada');
  end if;
  return new;
end;
$$;

drop trigger if exists supplier_invoice_receipts_check on public.supplier_invoice_receipts;
create trigger supplier_invoice_receipts_check before insert on public.supplier_invoice_receipts
  for each row execute function app.check_receipt_link();

-- Anular una entrega sin compra (no llegó o se anotó por error).
create or replace function public.void_purchase_receipt(p_company uuid, p_receipt uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_reason text := trim(coalesce(p_reason, ''));
begin
  perform app.require_permission(p_company, 'compra.anular');
  if char_length(v_reason) < 5 then
    perform app.fail('MOTIVO_REQUERIDO', 'explicá por qué se anula');
  end if;
  perform app.void_receipt(p_company, p_receipt, v_reason);
end;
$$;

-- Anular una compra; con p_keep_goods = false también sus entregas.
-- Devuelve {"pagos_anulados", "monto_devuelto", "entregas_anuladas"}.
create or replace function public.void_purchase(p_company uuid, p_invoice uuid, p_reason text, p_keep_goods boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_result jsonb;
  v_reason text := trim(coalesce(p_reason, ''));
  r        record;
  v_count  int := 0;
begin
  -- Permiso, motivo y todas las reglas de la compra: en la 27.
  v_result := public.void_supplier_invoice(p_company, p_invoice, v_reason);
  update public.supplier_invoices set voided_by = auth.uid() where id = p_invoice and company_id = p_company;
  if not coalesce(p_keep_goods, true) then
    for r in
      select ir.receipt_id from public.supplier_invoice_receipts ir
        join public.purchase_receipts pr on pr.id = ir.receipt_id and pr.company_id = p_company
       where ir.invoice_id = p_invoice
       order by pr.confirmed_at
    loop
      perform app.void_receipt(p_company, r.receipt_id, v_reason);
      v_count := v_count + 1;
    end loop;
  end if;
  return v_result || jsonb_build_object('entregas_anuladas', v_count);
end;
$$;

revoke execute on function app.void_receipt(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function app.undo_stock_in(uuid, public.stock_moves, text, text) from public, anon, authenticated;
revoke execute on function app.check_receipt_link() from public, anon, authenticated;
revoke execute on function public.void_purchase_receipt(uuid, uuid, text) from public, anon;
grant execute on function public.void_purchase_receipt(uuid, uuid, text) to authenticated;
revoke execute on function public.void_purchase(uuid, uuid, text, boolean) from public, anon;
grant execute on function public.void_purchase(uuid, uuid, text, boolean) to authenticated;
-- La app usa void_purchase; así nadie anula una compra sin dejar quién fue.
revoke execute on function public.void_supplier_invoice(uuid, uuid, text) from authenticated;

notify pgrst, 'reload schema';
