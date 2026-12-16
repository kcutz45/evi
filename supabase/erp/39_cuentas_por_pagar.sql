-- =====================================================================
-- 39_cuentas_por_pagar.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Cuentas por pagar a proveedores (Fase 5, Entrega A de
--            docs/ERP_CUENTAS_POR_PAGAR.md), encima de lo que ya existe
--            (06 supplier_invoices y payments; 11 allocate_payment):
--   1. A quién le debo: una fila por proveedor con deuda, vencido, lo que
--      vence en 7 días y antigüedad (supplier_payables).
--   2. Estado de cuenta de un proveedor: facturas abiertas y pagos
--      (supplier_statement).
--   3. Pagar a un proveedor: uno o varios documentos con un solo pago,
--      repartido solo o a mano; el efectivo de una caja se liga al turno
--      abierto y se resta al cuadrar (pay_supplier).
--   4. Pedir permiso al Dueño cuando el pago pasa el límite del gerente
--      (request_supplier_payment_approval).
--   5. Anular un pago equivocado sin anular la compra (void_supplier_payment).
--   6. El detalle del turno dice cuánto efectivo salió a proveedores.
--
-- POR QUÉ EXISTE: Decidido con el dueño (7-dic-2026): se le puede pagar al
--            proveedor con el efectivo del cajón y se resta al cuadrar; pagan
--            el Dueño y el gerente (el gerente hasta su límite; el cajero solo
--            con el permiso extra «pago.registrar»); solo el Dueño de la
--            empresa anula un pago; el reparto es automático (vence antes,
--            se paga antes) y se puede cambiar.
--            Antes la app pagaba con register_payment sin turno: el billete
--            salía del cajón y la caja quedaba faltante al cerrar.
--
-- REGLAS:
--   - Un pago nunca pasa de lo que se debe (no hay anticipos todavía) y se
--     reparte completo entre los documentos (REPARTO_NO_CUADRA).
--   - Efectivo solo de una cuenta de efectivo; transferencia, depósito y
--     cheque solo de un banco, y con número de boleta o de cheque.
--   - La autorización cubre proveedor, monto, cuenta, forma y boleta (no el
--     reparto ni el turno: app.supplier_payment_core).
--   - Pendiente para la Entrega B: register_payment (11) todavía acepta
--     pagos a proveedores sin estas reglas; la app lo usa hoy en Facturas y
--     al registrar compra. Cuando pasen a pay_supplier, cerrarlo para
--     direction = 'saliente' con proveedor.
--   - Efectivo de la cuenta de una caja con turno abierto: el pago entra al
--     turno de quien paga. Si el turno abierto es de otra persona:
--     CAJA_DE_OTRO (que pague quien tiene la caja, o de otra cuenta).
--   - Límite: el Dueño de la empresa no tiene; los demás, el de su rol
--     (pago_proveedor_monto). Arriba del límite, NECESITA_PERMISO: la app
--     pide la autorización con la misma clave y el mismo contenido, y
--     vuelve a llamar con approvals.pago_proveedor cuando el Dueño aprueba.
--   - Anular: solo el Dueño de la empresa, con motivo; no si el pago salió
--     de un turno que ya cerró ni si su mes está cerrado.
--   - Re-ejecutable.
--
-- DEPENDE DE: 01 a 38 (06 tablas; 09 fail/audit/has_permission/within_limit/
--             assert_approved/idem/post_ledger/money_ledger_account;
--             10 session_expected; 11 allocate_payment/request_approval;
--             27 reverse_entry_on; 31 is_company_owner, session_detail;
--             34 require_company_owner; 38 try_uuid).
-- USADO EN:   services/erp/porPagarService.ts (Entrega B)
-- =====================================================================

-- Documentos abiertos de un proveedor, sin filtros de fecha.
create index if not exists supplier_invoices_open_idx
  on public.supplier_invoices (company_id, supplier_id, due_date)
  where status = 'confirmada' and payment_status <> 'pagada';

-- Pagos de un proveedor (estado de cuenta).
create index if not exists payments_supplier_idx
  on public.payments (company_id, supplier_id, created_at)
  where supplier_id is not null;

-- Quien puede ver lo que se debe y pagar.
create or replace function app.require_payer(p_company uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    perform app.fail('SIN_SESION');
  end if;
  if not (app.has_permission(p_company, 'pago.registrar') or app.is_company_owner(p_company)) then
    perform app.fail('SIN_PERMISO', 'pago.registrar');
  end if;
end;
$$;

-- Lo que se le debe a un proveedor, documento por documento, del que vence
-- antes al que vence después: en ese orden se reparten los pagos.
create or replace function app.supplier_open_invoices(p_company uuid, p_supplier uuid)
returns table (invoice_id uuid, serie text, numero text, tipo text, fecha date, vence date,
               total numeric, pagado numeric, pendiente numeric)
language sql stable security definer set search_path = '' as $$
  select i.id, i.fel_series, i.fel_number, i.doc_kind, i.invoice_date, i.due_date,
         i.total, i.amount_paid, i.total - i.amount_paid
    from public.supplier_invoices i
   where i.company_id = p_company and i.supplier_id = p_supplier
     and i.status = 'confirmada' and i.amount_paid < i.total
   order by i.due_date, i.invoice_date, i.created_at, i.id;
$$;

-- ---------------------------------------------------------------------
-- 1. A quién le debo
-- ---------------------------------------------------------------------
create or replace function public.supplier_payables(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date := app.gt_today();
begin
  perform app.require_payer(p_company);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', s.id, 'nombre', s.name, 'nit', s.nit, 'telefono', s.phone, 'archivado', s.archived,
             'dias_credito', s.credit_days,
             'debe', d.debe, 'vencido', d.vencido, 'vence_7_dias', d.vence_7,
             'al_dia', d.al_dia, 'vencido_1_30', d.v30, 'vencido_31_60', d.v60, 'vencido_mas_60', d.vmas,
             'documentos', d.docs, 'vence_primero', d.vence_primero)
           order by d.vencido desc, d.vence_primero, lower(s.name))
      from public.suppliers s
      join lateral (
        select sum(i.total - i.amount_paid) as debe,
               coalesce(sum(i.total - i.amount_paid) filter (where i.due_date < v_today), 0) as vencido,
               coalesce(sum(i.total - i.amount_paid)
                          filter (where i.due_date between v_today and v_today + 7), 0) as vence_7,
               coalesce(sum(i.total - i.amount_paid) filter (where i.due_date >= v_today), 0) as al_dia,
               coalesce(sum(i.total - i.amount_paid)
                          filter (where v_today - i.due_date between 1 and 30), 0) as v30,
               coalesce(sum(i.total - i.amount_paid)
                          filter (where v_today - i.due_date between 31 and 60), 0) as v60,
               coalesce(sum(i.total - i.amount_paid) filter (where v_today - i.due_date > 60), 0) as vmas,
               count(*) as docs,
               min(i.due_date) as vence_primero
          from public.supplier_invoices i
         where i.company_id = p_company and i.supplier_id = s.id
           and i.status = 'confirmada' and i.amount_paid < i.total) d on d.docs > 0
     where s.company_id = p_company), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Estado de cuenta de un proveedor
-- ---------------------------------------------------------------------
create or replace function public.supplier_statement(p_company uuid, p_supplier uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_s public.suppliers%rowtype;
begin
  perform app.require_payer(p_company);
  select * into v_s from public.suppliers where id = p_supplier and company_id = p_company;
  if v_s.id is null then
    perform app.fail('PROVEEDOR_INVALIDO');
  end if;
  return jsonb_build_object(
    'proveedor', jsonb_build_object('id', v_s.id, 'nombre', v_s.name, 'nit', v_s.nit, 'telefono', v_s.phone,
                                    'archivado', v_s.archived, 'dias_credito', v_s.credit_days),
    'pendientes', coalesce((select jsonb_agg(jsonb_build_object(
                     'id', o.invoice_id, 'serie', o.serie, 'numero', o.numero, 'tipo', o.tipo,
                     'fecha', o.fecha, 'vence', o.vence, 'total', o.total, 'pagado', o.pagado,
                     'pendiente', o.pendiente))
                   from app.supplier_open_invoices(p_company, p_supplier) o), '[]'::jsonb),
    'pagos', coalesce((select jsonb_agg(jsonb_build_object(
                'id', p.id, 'fecha', p.payment_date, 'creado', p.created_at, 'monto', p.amount,
                'forma', p.method, 'referencia', p.reference, 'cuenta', a.name, 'estado', p.status,
                'motivo_anulacion', p.void_reason,
                -- Se puede anular: confirmado y, si salió de un turno, que siga abierto.
                'turno_abierto', coalesce(c.status = 'abierta', true),
                'documentos', (select coalesce(jsonb_agg(jsonb_build_object(
                                        'serie', i.fel_series, 'numero', i.fel_number, 'monto', pa.amount)), '[]'::jsonb)
                                 from public.payment_allocations pa
                                 join public.supplier_invoices i on i.id = pa.supplier_invoice_id
                                where pa.payment_id = p.id))
              order by p.created_at desc)
              from (select * from public.payments
                     where company_id = p_company and supplier_id = p_supplier and direction = 'saliente'
                     order by created_at desc limit 100) p
              join public.money_accounts a on a.id = p.money_account_id
              left join public.cash_sessions c on c.id = p.cash_session_id), '[]'::jsonb));
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Pagar
-- p_payload = {"supplier_id", "amount", "method": "efectivo"|"transferencia"|"deposito"|"cheque",
--              "money_account_id", "reference"? (obligatorio si no es efectivo),
--              "allocations"?: [{"document_id", "amount"}]   (sin esto: el que vence antes primero),
--              "approvals"?: {"pago_proveedor": uuid}}
-- ---------------------------------------------------------------------

-- Valida el pedido y lo deja listo: cuenta, turno y reparto. El resultado
-- es lo que se guarda y lo que el Dueño aprueba (misma huella). Con los
-- mismos datos y la misma deuda da siempre lo mismo.
create or replace function app.supplier_payment_plan(p_company uuid, p_payload jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_supplier uuid := app.try_uuid(p_payload->>'supplier_id');
  v_method   text := coalesce(p_payload->>'method', '');
  v_ref      text := nullif(btrim(coalesce(p_payload->>'reference', '')), '');
  v_amount   numeric;
  v_money    public.money_accounts%rowtype;
  v_session  uuid;
  v_alloc    jsonb := '[]'::jsonb;
  v_left     numeric;
  o          record;
begin
  -- Se valida antes de convertir: un dato mal formado da PAGO_INVALIDO, no un error crudo.
  if coalesce(p_payload->>'amount', '') !~ '^[0-9]{1,9}(\.[0-9]{1,2})?$'
     or v_method not in ('efectivo', 'transferencia', 'deposito', 'cheque') then
    perform app.fail('PAGO_INVALIDO');
  end if;
  v_amount := round((p_payload->>'amount')::numeric, 2);
  if v_amount <= 0 then
    perform app.fail('PAGO_INVALIDO');
  end if;
  if not exists (select 1 from public.suppliers where id = v_supplier and company_id = p_company) then
    perform app.fail('PROVEEDOR_INVALIDO');
  end if;

  select * into v_money from public.money_accounts
   where id = app.try_uuid(p_payload->>'money_account_id') and company_id = p_company and not archived;
  if v_money.id is null then
    perform app.fail('CUENTA_INVALIDA', 'elegí de qué cuenta sale el dinero');
  end if;
  -- Del cajón solo sale efectivo; de un banco, nunca efectivo: así la caja cuadra.
  if (v_method = 'efectivo') <> (v_money.kind = 'efectivo') or (v_method <> 'efectivo' and v_money.kind <> 'banco') then
    perform app.fail('METODO_NO_VA_CON_CUENTA');
  end if;
  if v_method <> 'efectivo' and v_ref is null then
    perform app.fail('FALTA_REFERENCIA', 'escribí el número de la boleta, la transferencia o el cheque');
  end if;

  -- Efectivo de la cuenta de una caja con turno abierto: sale de ese turno.
  if v_method = 'efectivo' then
    select s.id into v_session
      from public.cash_sessions s join public.cash_registers r on r.id = s.register_id
     where s.company_id = p_company and r.money_account_id = v_money.id and s.status = 'abierta'
       and s.opened_by = auth.uid()
     order by s.opened_at desc limit 1;
    if v_session is null and exists (
         select 1 from public.cash_sessions s join public.cash_registers r on r.id = s.register_id
          where s.company_id = p_company and r.money_account_id = v_money.id and s.status = 'abierta') then
      perform app.fail('CAJA_DE_OTRO', 'el turno abierto de esa caja es de otra persona');
    end if;
  end if;

  if jsonb_typeof(p_payload->'allocations') = 'array' and jsonb_array_length(p_payload->'allocations') > 0 then
    v_alloc := app.supplier_manual_allocations(p_company, v_supplier, v_amount, p_payload->'allocations');
  else
    v_left := v_amount;
    for o in select * from app.supplier_open_invoices(p_company, v_supplier) loop
      exit when v_left <= 0;
      v_alloc := v_alloc || jsonb_build_array(jsonb_build_object('document_id', o.invoice_id,
                                                                  'amount', least(v_left, o.pendiente)));
      v_left := v_left - least(v_left, o.pendiente);
    end loop;
    if v_left > 0 then
      perform app.fail('PAGO_MAYOR_A_LA_DEUDA', (v_amount - v_left)::text);
    end if;
  end if;

  return jsonb_build_object(
    'direction', 'saliente', 'supplier_id', v_supplier, 'money_account_id', v_money.id,
    'method', v_method, 'reference', v_ref, 'amount', v_amount,
    'cash_session_id', v_session, 'allocations', v_alloc);
end;
$$;

-- Reparto escrito a mano: cada documento del proveedor y abierto, sin pasar
-- de lo que falta, y la suma igual al pago. Se juntan los repetidos y se
-- ordenan como la deuda (misma huella aunque cambie el orden en la app).
create or replace function app.supplier_manual_allocations(p_company uuid, p_supplier uuid, p_amount numeric,
                                                           p_allocations jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  a      jsonb;
  v_out  jsonb;
  v_sum  numeric;
  v_ok   boolean;
begin
  for a in select value from jsonb_array_elements(p_allocations) loop
    -- En dos pasos: SQL no garantiza el orden de un «or» y el cast podría ir primero.
    if jsonb_typeof(a) <> 'object' or app.try_uuid(a->>'document_id') is null
       or coalesce(a->>'amount', '') !~ '^[0-9]{1,9}(\.[0-9]{1,2})?$' then
      perform app.fail('REPARTO_INVALIDO');
    end if;
    if (a->>'amount')::numeric <= 0 then
      perform app.fail('REPARTO_INVALIDO');
    end if;
  end loop;

  with pedido as (
    select app.try_uuid(value->>'document_id') as doc, sum(round((value->>'amount')::numeric, 2)) as monto
      from jsonb_array_elements(p_allocations) group by 1
  )
  select jsonb_agg(jsonb_build_object('document_id', p.doc, 'amount', p.monto)
                   order by o.vence, o.fecha, o.invoice_id),
         sum(p.monto),
         -- Un documento ajeno, pagado o de más deja el reparto inválido.
         bool_and(o.invoice_id is not null and p.monto <= o.pendiente)
    into v_out, v_sum, v_ok
    from pedido p
    left join app.supplier_open_invoices(p_company, p_supplier) o on o.invoice_id = p.doc;
  if v_ok is distinct from true then
    perform app.fail('REPARTO_INVALIDO', 'un documento no es de este proveedor, ya está pagado o el monto pasa lo que falta');
  end if;
  if v_sum <> p_amount then
    perform app.fail('REPARTO_NO_CUADRA', v_sum::text);
  end if;
  return v_out;
end;
$$;

-- Reintento del mismo pago (se perdió la respuesta): devuelve el pago ya
-- hecho. La misma clave con otro proveedor o monto es un error.
create or replace function app.supplier_payment_retry(p_company uuid, p_key uuid, p_supplier uuid, p_amount numeric)
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare
  v_pay public.payments%rowtype;
begin
  select * into v_pay from public.payments where company_id = p_company and idempotency_key = p_key;
  if v_pay.id is not null and (v_pay.direction <> 'saliente' or v_pay.supplier_id is distinct from p_supplier
                               or v_pay.amount <> p_amount) then
    perform app.fail('CLAVE_REUTILIZADA');
  end if;
  -- Un pago anulado no cuenta como hecho: la app tiene que empezar otro intento.
  if v_pay.status = 'anulado' then
    perform app.fail('CLAVE_REUTILIZADA', 'ese pago se anuló');
  end if;
  return v_pay.id;
end;
$$;

-- Lo que el Dueño aprueba: proveedor, monto, cuenta, forma y boleta. El
-- reparto y el turno quedan fuera: cambian solos si entra otra compra u
-- otro pago, o si se abre o cierra la caja, y no cambian lo aprobado.
create or replace function app.supplier_payment_core(p_plan jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select p_plan - 'allocations' - 'cash_session_id';
$$;

-- ¿Este pago necesita al Dueño? El Dueño de la empresa no tiene límite.
create or replace function app.supplier_payment_needs_approval(p_company uuid, p_amount numeric)
returns boolean language sql stable security definer set search_path = '' as $$
  select not (app.is_company_owner(p_company) or app.within_limit(p_company, 'pago_proveedor', p_amount, null));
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
  -- El turno se bloquea hasta el final: un cierre a la vez espera y cuenta
  -- este pago, o cierra antes y este pago falla (no entra a una caja contada).
  if v_plan->>'cash_session_id' is not null then
    perform 1 from public.cash_sessions
     where id = (v_plan->>'cash_session_id')::uuid and company_id = p_company and status = 'abierta'
       for update;
    if not found then
      perform app.fail('CAJA_CERRADA', 'el turno se cerró mientras pagabas');
    end if;
  end if;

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
-- 4. Pedir permiso para un pago arriba del límite. Devuelve la autorización
--    (la misma si ya se pidió con esa clave y ese contenido) o null si no
--    hace falta.
-- ---------------------------------------------------------------------
create or replace function public.request_supplier_payment_approval(p_company uuid, p_key uuid, p_payload jsonb,
                                                                    p_reason text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_plan jsonb;
  v_id   uuid;
begin
  perform app.require_payer(p_company);
  if p_key is null then
    perform app.fail('CLAVE_REQUERIDA');
  end if;
  v_plan := app.supplier_payment_plan(p_company, p_payload - 'approvals');
  if not app.supplier_payment_needs_approval(p_company, (v_plan->>'amount')::numeric) then
    return null;
  end if;
  select id into v_id from public.approval_requests
   where company_id = p_company and kind = 'pago_proveedor' and document_id = p_key
     and status in ('pendiente', 'aprobada') and payload_hash = app.payload_hash(app.supplier_payment_core(v_plan))
   order by requested_at desc limit 1;
  if v_id is not null then
    return v_id;
  end if;
  return public.request_approval(p_company, 'pago_proveedor', 'payment', p_key, app.supplier_payment_core(v_plan),
                                 (v_plan->>'amount')::numeric, null, nullif(btrim(coalesce(p_reason, '')), ''));
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Anular un pago (solo el Dueño de la empresa). Devuelve el monto.
-- ---------------------------------------------------------------------
create or replace function public.void_supplier_payment(p_company uuid, p_payment uuid, p_reason text)
returns numeric language plpgsql security definer set search_path = '' as $$
declare
  v_pay    public.payments%rowtype;
  v_reason text := btrim(coalesce(p_reason, ''));
  a        record;
begin
  perform app.require_company_owner(p_company);
  if char_length(v_reason) < 5 then
    perform app.fail('MOTIVO_REQUERIDO', 'explicá por qué se anula');
  end if;
  -- Primero los documentos y después el pago, como void_supplier_invoice (27):
  -- mismo orden de bloqueo, sin abrazo mortal entre dos anulaciones.
  perform 1 from public.supplier_invoices
   where company_id = p_company
     and id in (select supplier_invoice_id from public.payment_allocations where payment_id = p_payment)
   order by id
     for update;
  select * into v_pay from public.payments
   where id = p_payment and company_id = p_company and direction = 'saliente' and supplier_id is not null
     for update;
  if v_pay.id is null then
    perform app.fail('PAGO_INVALIDO');
  end if;
  if v_pay.status = 'anulado' then
    perform app.fail('PAGO_YA_ANULADO');
  end if;
  -- El efectivo de un turno ya contado no se cambia por detrás.
  if exists (select 1 from public.cash_sessions where id = v_pay.cash_session_id and status <> 'abierta') then
    perform app.fail('TURNO_CERRADO', 'este pago salió de una caja que ya cerró');
  end if;
  perform app.assert_period_open(p_company, v_pay.payment_date);

  -- Los documentos vuelven a deber lo que este pago les quitó.
  for a in select pa.supplier_invoice_id, pa.amount from public.payment_allocations pa
            where pa.payment_id = v_pay.id and pa.supplier_invoice_id is not null
            order by pa.supplier_invoice_id loop
    update public.supplier_invoices
       set amount_paid = amount_paid - a.amount,
           payment_status = case when amount_paid - a.amount = 0 then 'pendiente' else 'parcial' end
     where id = a.supplier_invoice_id and company_id = p_company;
  end loop;
  -- El dinero vuelve a su cuenta en la fecha del pago (mismo mes).
  if v_pay.ledger_entry_id is not null then
    perform app.reverse_entry_on(v_pay.ledger_entry_id, v_pay.payment_date, 'Anulación de pago a proveedor — ' || v_reason);
  end if;
  update public.payments set status = 'anulado', voided_at = now(), void_reason = v_reason where id = v_pay.id;
  perform app.audit(p_company, 'pago.anular', 'payments', v_pay.id::text,
    jsonb_build_object('status', v_pay.status, 'monto', v_pay.amount),
    jsonb_build_object('status', 'anulado'), v_reason);
  return v_pay.amount;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Detalle del turno (31) con el efectivo que salió a proveedores. El
--    esperado (10, session_expected) ya lo restaba; aquí solo se muestra.
--    OJO: si se vuelve a correr 31, correr este otra vez.
-- ---------------------------------------------------------------------
create or replace function app.session_detail(p_session public.cash_sessions)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'fondo', p_session.opening_amount,
    'formas', coalesce((select jsonb_object_agg(method, monto)
                          from (select method, sum(amount) as monto from public.payments
                                 where cash_session_id = p_session.id and direction = 'entrante'
                                   and status = 'confirmado'
                                 group by method) f), '{}'::jsonb),
    'entradas', (select coalesce(sum(amount), 0) from public.cash_movements
                  where session_id = p_session.id and kind = 'entrada'),
    'salidas', (select coalesce(sum(amount), 0) from public.cash_movements
                 where session_id = p_session.id and kind <> 'entrada'),
    'pagos_proveedores', (select coalesce(sum(amount), 0) from public.payments
                           where cash_session_id = p_session.id and direction = 'saliente'
                             and method = 'efectivo' and status = 'confirmado'));
$$;

revoke all on function app.require_payer(uuid) from public, anon, authenticated;
revoke all on function app.supplier_open_invoices(uuid, uuid) from public, anon, authenticated;
revoke all on function app.supplier_payment_plan(uuid, jsonb) from public, anon, authenticated;
revoke all on function app.supplier_manual_allocations(uuid, uuid, numeric, jsonb) from public, anon, authenticated;
revoke all on function app.supplier_payment_retry(uuid, uuid, uuid, numeric) from public, anon, authenticated;
revoke all on function app.supplier_payment_needs_approval(uuid, numeric) from public, anon, authenticated;
revoke all on function app.supplier_payment_core(jsonb) from public, anon, authenticated;
revoke execute on function public.supplier_payables(uuid) from public, anon;
grant execute on function public.supplier_payables(uuid) to authenticated;
revoke execute on function public.supplier_statement(uuid, uuid) from public, anon;
grant execute on function public.supplier_statement(uuid, uuid) to authenticated;
revoke execute on function public.pay_supplier(uuid, uuid, jsonb) from public, anon;
grant execute on function public.pay_supplier(uuid, uuid, jsonb) to authenticated;
revoke execute on function public.request_supplier_payment_approval(uuid, uuid, jsonb, text) from public, anon;
grant execute on function public.request_supplier_payment_approval(uuid, uuid, jsonb, text) to authenticated;
revoke execute on function public.void_supplier_payment(uuid, uuid, text) from public, anon;
grant execute on function public.void_supplier_payment(uuid, uuid, text) to authenticated;

notify pgrst, 'reload schema';
