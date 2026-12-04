-- =====================================================================
-- 27_anular_compra.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Anular una compra registrada (factura, recibo o sin
--            documento) cuando se registró mal: otro número, otro total,
--            otro proveedor o la recepción equivocada.
--
-- POR QUÉ EXISTE: Nadie borra nada (12_seguridad.sql). Sin esto, una
--            compra mal registrada se quedaba para siempre en el libro de
--            compras y en lo que se le debe al proveedor. Aquí se anula
--            con motivo, se revierte todo lo que dejó en el libro y la
--            mercadería queda otra vez «sin registrar» para hacerlo bien.
--
-- REGLAS:
--   - Permiso nuevo compra.anular (Dueño y Gerente).
--   - Motivo obligatorio (mínimo 5 letras); queda en la bitácora.
--   - Solo compras confirmadas. Un reintento recibe COMPRA_YA_ANULADA.
--   - El mes de la compra y el de cada pago deben estar abiertos: un mes
--     cerrado no cambia (lo mismo que dirá el reporte del contador).
--   - Se revierten, con la misma fecha del original para que el mes
--     cuadre con el libro de compras:
--       * el asiento de la compra (ledger_entry_id),
--       * los ajustes de IVA de la 26 (document_type
--         'supplier_invoice_vat_fix'),
--       * los pagos hechos solo a esta compra (el dinero vuelve a la
--         cuenta de donde salió y el pago queda anulado).
--   - Si un pago también cubrió otras compras, no se anula nada
--     (PAGO_COMPARTIDO): habría que partir ese pago, y eso no existe aún.
--   - Tampoco si un pago era anticipo (le sobra sin repartir) o salió de
--     un turno de caja ya cerrado (TURNO_CERRADO), igual que void_sale.
--   - Si tiene notas de crédito (borrador o confirmadas), tampoco
--     (COMPRA_CON_NOTAS).
--   - Sin autorización por monto: el permiso ya es solo Dueño y Gerente.
--   - La mercadería NO sale de bodega: la recepción sigue confirmada y
--     queda libre para registrar la compra correcta. Devolver mercadería
--     al proveedor es una nota de crédito (pendiente).
--
-- DEPENDE DE: 01 a 26.
-- USADO EN:   public.void_purchase (28_anular_entrega.sql)
-- =====================================================================

insert into public.permissions (code, description)
values ('compra.anular', 'Anular compras registradas')
on conflict do nothing;

insert into public.role_permissions (role_code, permission_code)
values ('dueno', 'compra.anular'), ('gerente', 'compra.anular')
on conflict do nothing;

-- Como app.reverse_entry (09), pero en la fecha que se le da: la
-- anulación cae en el mismo mes que el documento original.
create or replace function app.reverse_entry_on(p_entry uuid, p_date date, p_description text)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_old public.ledger_entries%rowtype;
  v_new uuid;
begin
  select * into v_old from public.ledger_entries where id = p_entry;
  if v_old.id is null then
    perform app.fail('ASIENTO_INVALIDO');
  end if;
  perform app.assert_period_open(v_old.company_id, p_date);
  insert into public.ledger_entries (company_id, entry_date, description, document_type, document_id, reverses_id)
  values (v_old.company_id, p_date, p_description, v_old.document_type, v_old.document_id, v_old.id)
  returning id into v_new;
  insert into public.ledger_lines (entry_id, company_id, account_id, debit, credit, customer_id,
                                   supplier_id, partner_company_id, money_account_id, memo)
  select v_new, company_id, account_id, credit, debit, customer_id, supplier_id,
         partner_company_id, money_account_id, memo
    from public.ledger_lines where entry_id = p_entry;
  return v_new;
end;
$$;

-- Devuelve {"pagos_anulados": n, "monto_devuelto": n}.
create or replace function public.void_supplier_invoice(p_company uuid, p_invoice uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_doc     public.supplier_invoices%rowtype;
  v_reason  text := trim(coalesce(p_reason, ''));
  v_label   text;
  v_pay     public.payments%rowtype;
  v_entry   record;
  v_count   int := 0;
  v_back    numeric := 0;
  v_closed  date;
begin
  perform app.require_permission(p_company, 'compra.anular');
  if char_length(v_reason) < 5 then
    perform app.fail('MOTIVO_REQUERIDO', 'explicá por qué se anula');
  end if;

  select * into v_doc from public.supplier_invoices
   where id = p_invoice and company_id = p_company for update;
  if v_doc.id is null then
    perform app.fail('DOCUMENTO_INVALIDO');
  end if;
  if v_doc.status = 'anulada' then
    perform app.fail('COMPRA_YA_ANULADA', v_doc.fel_number);
  end if;
  if v_doc.status <> 'confirmada' then
    perform app.fail('DOCUMENTO_INVALIDO', v_doc.status);
  end if;
  perform app.assert_period_open(p_company, v_doc.invoice_date);

  if exists (select 1 from public.supplier_credit_notes
              where invoice_id = v_doc.id and company_id = p_company and status in ('borrador', 'confirmada')) then
    perform app.fail('COMPRA_CON_NOTAS');
  end if;
  -- Un pago que también cubrió otra compra no se puede devolver entero.
  if exists (select 1 from public.payment_allocations a
               join public.payments p on p.id = a.payment_id and p.company_id = p_company and p.status = 'confirmado'
              where a.payment_id in (select payment_id from public.payment_allocations where supplier_invoice_id = v_doc.id)
                and a.supplier_invoice_id is distinct from v_doc.id) then
    perform app.fail('PAGO_COMPARTIDO');
  end if;
  -- Un anticipo (pago con resto sin repartir) tampoco: se perdería el resto.
  if exists (select 1 from public.payments p
              where p.company_id = p_company and p.status = 'confirmado' and p.amount_allocated <> p.amount
                and p.id in (select payment_id from public.payment_allocations where supplier_invoice_id = v_doc.id)) then
    perform app.fail('PAGO_COMPARTIDO', 'anticipo');
  end if;
  -- El efectivo de un turno ya contado no se cambia por detrás.
  if exists (select 1 from public.payments p join public.cash_sessions c on c.id = p.cash_session_id
              where p.company_id = p_company and p.status = 'confirmado' and c.status <> 'abierta'
                and p.id in (select payment_id from public.payment_allocations where supplier_invoice_id = v_doc.id)) then
    perform app.fail('TURNO_CERRADO', 'un pago de esta compra salió de una caja que ya cerró');
  end if;
  -- Antes de tocar nada: el mes de cada pago también tiene que estar abierto.
  select min(p.payment_date) into v_closed from public.payments p
   where p.company_id = p_company and p.status = 'confirmado'
     and p.id in (select payment_id from public.payment_allocations where supplier_invoice_id = v_doc.id)
     and exists (select 1 from public.periods pr where pr.company_id = p_company and pr.status = 'cerrado'
                   and pr.year = extract(year from p.payment_date) and pr.month = extract(month from p.payment_date));
  if v_closed is not null then
    perform app.fail('PERIODO_CERRADO', 'el pago del ' || to_char(v_closed, 'DD/MM/YYYY'));
  end if;

  v_label := trim(both '-' from v_doc.fel_series || '-' || v_doc.fel_number);

  -- 1. Pagos de esta compra: el dinero vuelve a su cuenta en la fecha del pago.
  for v_pay in
    select p.* from public.payments p
     where p.company_id = p_company and p.status = 'confirmado'
       and p.id in (select payment_id from public.payment_allocations where supplier_invoice_id = v_doc.id)
     order by p.payment_date, p.created_at
       for update
  loop
    if v_pay.ledger_entry_id is not null then
      perform app.reverse_entry_on(v_pay.ledger_entry_id, v_pay.payment_date,
                                   'Anulación de pago de la compra ' || v_label);
    end if;
    update public.payments set status = 'anulado', voided_at = now(), void_reason = v_reason where id = v_pay.id;
    v_count := v_count + 1;
    v_back := v_back + v_pay.amount;
  end loop;

  -- 2. La compra y sus ajustes de IVA, en la fecha de la compra (solo los
  --    que no se hayan revertido ya).
  for v_entry in
    select e.id from public.ledger_entries e
     where e.company_id = p_company and e.document_id = v_doc.id and e.reverses_id is null
       and (e.id = v_doc.ledger_entry_id or e.document_type = 'supplier_invoice_vat_fix')
       and not exists (select 1 from public.ledger_entries r where r.reverses_id = e.id)
     order by e.created_at desc
  loop
    perform app.reverse_entry_on(v_entry.id, v_doc.invoice_date, 'Anulación de la compra ' || v_label || ' — ' || v_reason);
  end loop;

  update public.supplier_invoices
     set status = 'anulada', voided_at = now(), void_reason = v_reason,
         amount_paid = 0, payment_status = 'pendiente'
   where id = v_doc.id;

  perform app.audit(p_company, 'compra.anular', 'supplier_invoices', v_doc.id::text,
    jsonb_build_object('status', v_doc.status, 'total', v_doc.total, 'amount_paid', v_doc.amount_paid),
    jsonb_build_object('status', 'anulada', 'pagos_anulados', v_count, 'monto_devuelto', v_back),
    v_reason);
  return jsonb_build_object('pagos_anulados', v_count, 'monto_devuelto', v_back);
end;
$$;

revoke execute on function app.reverse_entry_on(uuid, date, text) from public, anon, authenticated;
-- Sin grant a authenticated: la app anula con public.void_purchase (28),
-- que además guarda quién anuló. Volver a correr este archivo no lo abre.
revoke execute on function public.void_supplier_invoice(uuid, uuid, text) from public, anon, authenticated;

notify pgrst, 'reload schema';
