-- =====================================================================
-- 72_dinero_seguro.sql — EVI ERP
-- PROPÓSITO: Cerrar casos en que el dinero podía quedar mal registrado:
--            cobros sin turno, una entrega con dos compras, devoluciones
--            mayores a lo pagado, reintentos de pago con otros datos y
--            movimientos que entran mientras la caja se cierra.
--
-- POR QUÉ EXISTE: Revisión de dinero y concurrencia (31-dic-2026).
--
-- DECISIONES:
--   - Lo que depende del turno se revisa en las tablas (triggers) y no en
--     cada función: vale para ventas, abonos, pagos y anulaciones, también
--     las que se escriban después.
--   - El turno se bloquea FOR SHARE: las ventas no se estorban entre sí,
--     solo esperan a un cierre en curso.
--   - Re-ejecutable. No cambia nada de lo ya guardado. Si se vuelve a
--     correr 12, 28, 61 o 67, correr este otra vez.
--
-- DEPENDE DE: 01 a 57, 59 a 63 y 65 a 71 (no necesita 58 ni 64).
-- USADO EN:   services/erp/porPagarService.ts, compraService.ts,
--             faltantesService.ts, ventaService.ts, cajaService.ts
-- PROBADO EN: tests/dinero_seguro.mjs
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Los pagos solo entran por las funciones que revisan turno, cuenta y
--    saldo (register_customer_payment, pay_supplier). Estas llaman a
--    register_payment por dentro y siguen funcionando.
-- ---------------------------------------------------------------------
revoke execute on function public.register_payment(uuid, uuid, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. Una entrega, una sola compra. FOR UPDATE y no FOR SHARE: dos compras
--    a la vez se estorban, y la segunda ya ve la primera.
-- ---------------------------------------------------------------------
create or replace function app.check_receipt_link()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_status text;
begin
  select status into v_status from public.purchase_receipts where id = new.receipt_id for update;
  if v_status is distinct from 'confirmada' then
    perform app.fail('RECEPCION_INVALIDA', 'la entrega ya no está confirmada');
  end if;
  if exists (select 1 from public.supplier_invoice_receipts ir join public.supplier_invoices i on i.id = ir.invoice_id
              where ir.receipt_id = new.receipt_id and ir.invoice_id <> new.invoice_id and i.status <> 'anulada') then
    perform app.fail('RECEPCION_YA_FACTURADA');
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. El proveedor no devuelve más dinero del que se le entregó. Lo que
--    rebajó con un saldo a favor cuenta como pagado, pero no es dinero.
-- ---------------------------------------------------------------------
create or replace function app.invoice_money_left(p_invoice uuid, p_amount_paid numeric, p_except uuid)
returns numeric language sql stable set search_path = '' as $$
  select p_amount_paid
       - coalesce((select sum(amount) from public.supplier_credit_applications
                    where invoice_id = p_invoice and status = 'confirmada'), 0)
       - coalesce((select sum(amount) from public.purchase_shortages
                    where invoice_id = p_invoice and status = 'confirmada' and how = 'dinero'
                      and id is distinct from p_except), 0);
$$;

create or replace function app.check_refund_amount()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.amount > app.invoice_money_left(new.invoice_id,
       (select amount_paid from public.supplier_invoices where id = new.invoice_id), new.id) then
    perform app.fail('DEVOLUCION_MAYOR_A_LO_PAGADO');
  end if;
  return new;
end;
$$;
drop trigger if exists purchase_shortages_refund_amount on public.purchase_shortages;
create trigger purchase_shortages_refund_amount before update of amount on public.purchase_shortages
  for each row when (new.how = 'dinero' and new.status = 'confirmada' and new.amount > old.amount)
  execute function app.check_refund_amount();

-- Un pago no se anula si el proveedor ya devolvió parte de ese dinero.
create or replace function app.check_refund_covered()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.purchase_shortages
              where invoice_id = new.id and status = 'confirmada' and how = 'dinero')
     and app.invoice_money_left(new.id, new.amount_paid, null) < 0 then
    perform app.fail('PAGO_CON_DEVOLUCION');
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. Deshacer una devolución (61) saca dinero: revisa que alcance.
-- ---------------------------------------------------------------------
create or replace function public.void_purchase_shortage(p_company uuid, p_shortage uuid, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_reason text := trim(coalesce(p_reason, ''));
  v_s      public.purchase_shortages%rowtype;
  v_note   public.supplier_credit_notes%rowtype;
  v_here   numeric;
  v_undo   uuid;
  v_fix    record;
begin
  perform app.require_permission(p_company, 'compra.anular');
  if char_length(v_reason) < 5 then
    perform app.fail('MOTIVO_REQUERIDO', 'explique por qué se deshace');
  end if;
  perform 1 from public.supplier_invoices where company_id = p_company
     and id = (select invoice_id from public.purchase_shortages where id = p_shortage and company_id = p_company) for update;
  perform 1 from public.purchase_orders where company_id = p_company
     and id = (select order_id from public.purchase_shortages where id = p_shortage and company_id = p_company) for update;
  select * into v_s from public.purchase_shortages where id = p_shortage and company_id = p_company for update;
  if v_s.id is null then
    perform app.fail('FALTANTE_INVALIDO');
  end if;
  if v_s.status = 'anulada' then
    perform app.fail('FALTANTE_YA_DESHECHO');
  end if;
  -- La cuenta antes que el turno, siempre en ese orden (67).
  if v_s.how = 'dinero' then
    perform app.lock_money(p_company, array[v_s.money_account_id]);
  end if;

  if v_s.credit_note_id is not null then
    select * into v_note from public.supplier_credit_notes where id = v_s.credit_note_id for update;
    select coalesce(sum(amount), 0) into v_here from public.supplier_credit_applications
     where credit_note_id = v_note.id and invoice_id = v_s.invoice_id and status = 'confirmada';
    if v_note.amount_applied <> v_here then
      perform app.fail('SALDO_YA_USADO');
    end if;
    update public.supplier_credit_applications set status = 'anulada' where credit_note_id = v_note.id and status = 'confirmada';
    update public.supplier_credit_notes set status = 'anulada', amount_applied = 0 where id = v_note.id;
    update public.supplier_invoices
       set amount_paid = amount_paid - v_here,
           payment_status = case when amount_paid - v_here = 0 then 'pendiente' when amount_paid - v_here = total then 'pagada' else 'parcial' end
     where id = v_s.invoice_id;
  end if;
  if v_s.cash_session_id is not null then
    perform 1 from public.cash_sessions where id = v_s.cash_session_id and status = 'abierta' for update;
    if not found then
      perform app.fail('TURNO_CERRADO', 'el dinero entró a una caja que ya cerró');
    end if;
  end if;
  -- Antes de revertir el asiento: después, el saldo ya vendría rebajado.
  if v_s.how = 'dinero' then
    perform app.require_money(p_company, v_s.money_account_id, v_s.amount);
  end if;
  if v_s.ledger_entry_id is not null then
    v_undo := app.reverse_entry_on(v_s.ledger_entry_id, app.gt_today(), 'Se deshizo el faltante — ' || v_reason);
  end if;
  if v_s.how = 'dinero' then
    perform app.shortage_money_move(p_company, v_s.money_account_id, v_s.cash_session_id, v_undo, v_s.amount, false,
                                    'Se deshizo una devolución de proveedor');
  end if;
  update public.purchase_shortages set status = 'anulada', voided_by = auth.uid(), voided_at = now(), void_reason = v_reason
   where id = v_s.id;

  -- Los centavos o la pérdida del cierre: el pedido se abre otra vez con todo lo que falta.
  for v_fix in
    select e.id from public.ledger_entries e
     where e.company_id = p_company and e.document_type = 'route_purchase_fix' and e.document_id = v_s.invoice_id
       and e.reverses_id is null and not exists (select 1 from public.ledger_entries r where r.reverses_id = e.id)
       and not exists (select 1 from public.purchase_shortages s where s.ledger_entry_id = e.id and s.status = 'confirmada')
  loop
    perform app.reverse_entry_on(v_fix.id, app.gt_today(), 'La entrega se abrió otra vez');
  end loop;
  update public.purchase_order_lines ol set qty_settled = ol.qty_settled - sl.quantity
    from public.purchase_shortage_lines sl where sl.shortage_id = v_s.id and sl.order_line_id = ol.id;
  update public.purchase_orders o
     set status = case when exists (select 1 from public.purchase_order_lines where order_id = o.id and qty_received > 0)
                       then 'recibida_parcial' else 'confirmada' end,
         closed_by = null, closed_at = null, close_reason = null
   where o.id = v_s.order_id;
  perform app.audit(p_company, 'compra.deshacer_faltante', 'purchase_shortages', v_s.id::text,
    jsonb_build_object('como', v_s.how, 'monto', v_s.amount), jsonb_build_object('status', 'anulada'), v_reason);
  return v_s.order_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Reintento de un pago (67): la misma clave con otra cuenta, forma o
--    referencia es un error; no se da por hecho el primero en silencio.
-- ---------------------------------------------------------------------
create or replace function app.assert_same_payment(p_payment uuid, p_payload jsonb)
returns void language plpgsql stable set search_path = '' as $$
declare
  v_pay public.payments%rowtype;
begin
  select * into v_pay from public.payments where id = p_payment;
  if v_pay.money_account_id is distinct from app.try_uuid(p_payload->>'money_account_id')
     or v_pay.method is distinct from coalesce(p_payload->>'method', 'efectivo')
     or v_pay.reference is distinct from nullif(btrim(coalesce(p_payload->>'reference', '')), '') then
    perform app.fail('CLAVE_REUTILIZADA', 'ese pago ya se registró con otra cuenta o forma de pago');
  end if;
end;
$$;

create or replace function public.pay_supplier(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_supplier uuid := app.try_uuid(p_payload->>'supplier_id');
  v_amount   numeric;
  v_existing uuid;
  v_plan     jsonb;
  v_approval uuid := app.try_uuid(p_payload->'approvals'->>'pago_proveedor');
  v_id       uuid := gen_random_uuid();
  v_alloc    numeric;
  v_entry    uuid;
begin
  perform app.require_payer(p_company);
  if p_key is null then
    perform app.fail('CLAVE_REQUERIDA');
  end if;
  if coalesce(p_payload->>'amount', '') !~ '^[0-9]{1,9}(\.[0-9]{1,2})?$' then
    perform app.fail('PAGO_INVALIDO');
  end if;
  v_amount := round((p_payload->>'amount')::numeric, 2);
  v_existing := app.supplier_payment_retry(p_company, p_key, v_supplier, v_amount);
  if v_existing is not null then
    perform app.assert_same_payment(v_existing, p_payload);
    return v_existing;
  end if;

  -- Se bloquean los documentos abiertos: dos pagos a la vez no pagan lo mismo.
  perform 1 from public.supplier_invoices
   where company_id = p_company and supplier_id = v_supplier and status = 'confirmada' and amount_paid < total
   order by id
   for update;
  -- Otra vez el reintento, ya con el bloqueo: si el primero todavía corría,
  -- aquí ya terminó y se devuelve su pago.
  v_existing := app.supplier_payment_retry(p_company, p_key, v_supplier, v_amount);
  if v_existing is not null then
    perform app.assert_same_payment(v_existing, p_payload);
    return v_existing;
  end if;

  v_plan := app.supplier_payment_plan(p_company, p_payload - 'approvals');
  if app.supplier_payment_needs_approval(p_company, v_amount) then
    if v_approval is null then
      perform app.fail('NECESITA_PERMISO', v_amount::text);
    end if;
    perform app.assert_approved(p_company, v_approval, 'pago_proveedor', p_key, app.supplier_payment_core(v_plan), v_amount);
  end if;
  v_existing := app.idem_begin(p_company, p_key, 'payment', v_plan);
  if v_existing is not null then
    return v_existing;
  end if;
  -- La cuenta antes que el turno, siempre en ese orden.
  perform app.lock_money(p_company, array[(v_plan->>'money_account_id')::uuid]);
  -- El turno se bloquea hasta el final: un cierre a la vez espera y cuenta
  -- este pago, o cierra antes y este pago falla (no entra a una caja contada).
  if v_plan->>'cash_session_id' is not null then
    perform 1 from public.cash_sessions
     where id = (v_plan->>'cash_session_id')::uuid and company_id = p_company and status = 'abierta'
       for update;
    if not found then
      perform app.fail('CAJA_CERRADA', 'el turno se cerró mientras se guardaba el pago');
    end if;
  end if;
  perform app.require_money(p_company, (v_plan->>'money_account_id')::uuid, v_amount);

  begin
    insert into public.payments (id, company_id, direction, supplier_id, money_account_id, cash_session_id,
                                 method, reference, amount, payment_date, approval_id, idempotency_key)
    values (v_id, p_company, 'saliente', v_supplier, (v_plan->>'money_account_id')::uuid,
            (v_plan->>'cash_session_id')::uuid, v_plan->>'method', v_plan->>'reference', v_amount,
            app.gt_today(), v_approval, p_key);
  exception when unique_violation then
    perform app.fail('BOLETA_DUPLICADA', 'esa referencia ya se registró en esa cuenta');
  end;
  v_alloc := app.allocate_payment(p_company, v_id, false, v_supplier, v_plan->'allocations');
  if v_alloc <> v_amount then
    perform app.fail('REPARTO_NO_CUADRA', v_alloc::text);
  end if;
  v_entry := app.post_ledger(p_company, app.gt_today(), 'Pago a proveedor', 'payment', v_id, jsonb_build_array(
    jsonb_build_object('account', 'cxp', 'supplier_id', v_supplier, 'debit', v_amount),
    jsonb_build_object('account_id', app.money_ledger_account(p_company, (v_plan->>'money_account_id')::uuid),
                       'money_account_id', (v_plan->>'money_account_id')::uuid, 'credit', v_amount)));
  update public.payments set amount_allocated = v_alloc, ledger_entry_id = v_entry where id = v_id;
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'pago.registrar', 'payments', v_id::text, null, v_plan);
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Nada entra ni se anula en un turno que se está cerrando. El cierre lo
--    bloquea FOR UPDATE: esto espera y, si ya cerró, falla.
-- ---------------------------------------------------------------------
create or replace function app.assert_session_open(p_session uuid)
returns void language plpgsql set search_path = '' as $$
declare
  v_status text;
begin
  select status into v_status from public.cash_sessions where id = p_session for share;
  if v_status is distinct from 'abierta' then
    perform app.fail('CAJA_CERRADA', 'el turno se cerró mientras se guardaba');
  end if;
end;
$$;

create or replace function app.check_open_session()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform app.assert_session_open(new.cash_session_id);
  return new;
end;
$$;

create or replace function app.check_open_session_move()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform app.assert_session_open(new.session_id);
  return new;
end;
$$;

drop trigger if exists sales_open_session on public.sales;
create trigger sales_open_session before insert on public.sales
  for each row when (new.cash_session_id is not null) execute function app.check_open_session();
drop trigger if exists payments_open_session on public.payments;
create trigger payments_open_session before insert on public.payments
  for each row when (new.cash_session_id is not null) execute function app.check_open_session();
drop trigger if exists payments_void_open_session on public.payments;
create trigger payments_void_open_session before update of status on public.payments
  for each row when (new.cash_session_id is not null and new.status is distinct from old.status)
  execute function app.check_open_session();
drop trigger if exists cash_movements_open_session on public.cash_movements;
create trigger cash_movements_open_session before insert on public.cash_movements
  for each row execute function app.check_open_session_move();

-- ---------------------------------------------------------------------
-- 7. «NaN» pasa por mayor que cero: se rechaza en todo movimiento nuevo.
--    NOT VALID: no revisa lo ya guardado, solo lo que entre desde ahora.
-- ---------------------------------------------------------------------
alter table public.stock_moves drop constraint if exists stock_moves_real_numbers;
alter table public.stock_moves add constraint stock_moves_real_numbers
  check (quantity <> 'NaN' and unit_cost <> 'NaN') not valid;

-- ---------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------
revoke all on function app.check_receipt_link() from public, anon, authenticated;
revoke all on function app.invoice_money_left(uuid, numeric, uuid) from public, anon, authenticated;
revoke all on function app.check_refund_amount() from public, anon, authenticated;
revoke all on function app.check_refund_covered() from public, anon, authenticated;
revoke all on function app.assert_same_payment(uuid, jsonb) from public, anon, authenticated;
revoke all on function app.assert_session_open(uuid) from public, anon, authenticated;
revoke all on function app.check_open_session() from public, anon, authenticated;
revoke all on function app.check_open_session_move() from public, anon, authenticated;
revoke execute on function public.void_purchase_shortage(uuid, uuid, text) from public, anon;
revoke execute on function public.pay_supplier(uuid, uuid, jsonb) from public, anon;
grant execute on function public.void_purchase_shortage(uuid, uuid, text) to authenticated;
grant execute on function public.pay_supplier(uuid, uuid, jsonb) to authenticated;

notify pgrst, 'reload schema';
