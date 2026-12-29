-- =====================================================================
-- 67_solicitar_fondos.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: No pagar con dinero que no está, y pedirlo:
--   1. pay_supplier y las salidas de caja revisan que la cuenta alcance.
--   2. request_funds(): quien paga o mueve efectivo pide fondos para una cuenta.
--   3. approve_funds(): el Dueño elige de qué cuenta salen y el dinero se
--      traslada en el mismo paso. Rechazar es decide_approval, como siempre.
--   4. Lo que entra o sale del cajón con turno abierto cuenta en el cierre.
--
-- POR QUÉ EXISTE: Pedido del dueño (29-dic-2026): cuentas más controladas y
--            un aviso cuando el cajero necesita fondos para pagar. Antes una
--            cuenta podía quedar en negativo sin que nadie lo notara.
--
-- REGLAS:
--   - Cuánto hay: con turno abierto, el efectivo esperado del turno (incluye
--     el fondo con que se abrió); sin turno o en un banco, el saldo del libro.
--   - El mensaje de falta de saldo no dice cuánto hay: el cierre es a ciegas.
--   - Solo el Dueño de la empresa entrega fondos.
--   - Orden de bloqueo: cuentas de dinero (por id) y después el turno.
--   - Re-ejecutable. No cambia movimientos ya guardados. Si se vuelve a
--     correr 10, 24, 38, 39 o 48, correr este otra vez.
--
-- DEPENDE DE: 01 a 48.
-- USADO EN:   services/erp/fondosService.ts, pagoService.ts, porPagarService.ts,
--             cajaService.ts
-- PROBADO EN: tests/solicitar_fondos.mjs
-- =====================================================================

alter table public.approval_requests drop constraint if exists approval_requests_kind_check;
alter table public.approval_requests add constraint approval_requests_kind_check check (kind in (
  'descuento', 'anulacion', 'devolucion', 'intercompania', 'precio', 'bajo_costo', 'liquidacion',
  'pago_proveedor', 'merma', 'credito', 'promocion', 'diferencia_caja', 'fondos', 'otro'));

-- ---------------------------------------------------------------------
-- 1. Cuánto hay en una cuenta
-- ---------------------------------------------------------------------
create or replace function app.money_session(p_company uuid, p_account uuid)
returns uuid language sql stable set search_path = '' as $$
  select s.id from public.cash_sessions s join public.cash_registers r on r.id = s.register_id
   where s.company_id = p_company and r.money_account_id = p_account and s.status = 'abierta'
   order by s.opened_at desc limit 1;
$$;

create or replace function app.money_available(p_company uuid, p_account uuid)
returns numeric language sql stable set search_path = '' as $$
  select coalesce(
    app.session_expected(app.money_session(p_company, p_account)),
    (select sum(l.debit - l.credit) from public.money_accounts m
       join public.ledger_lines l on l.account_id = m.ledger_account_id and l.company_id = p_company
      where m.id = p_account and m.company_id = p_company), 0);
$$;

-- Lo que se puede sacar hoy de cada cuenta: lo mismo que revisan los pagos.
-- money_account_balances (22) sigue siendo el saldo del libro.
create or replace function public.money_account_available(p_company uuid)
returns table (money_account_id uuid, available numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_permission(p_company, 'config.editar');
  return query
    select m.id, app.money_available(p_company, m.id) from public.money_accounts m where m.company_id = p_company;
end;
$$;

-- Dos salidas a la vez no leen el mismo saldo.
create or replace function app.lock_money(p_company uuid, p_accounts uuid[])
returns void language plpgsql set search_path = '' as $$
begin
  perform 1 from public.money_accounts where company_id = p_company and id = any(p_accounts) order by id for update;
end;
$$;

create or replace function app.require_money(p_company uuid, p_account uuid, p_amount numeric)
returns void language plpgsql stable set search_path = '' as $$
begin
  if p_amount > app.money_available(p_company, p_account) then
    perform app.fail('SALDO_INSUFICIENTE', (select name from public.money_accounts where id = p_account and company_id = p_company));
  end if;
end;
$$;

-- Deja en el turno abierto lo que entró o salió del cajón por otra vía (el
-- asiento ya está hecho). Sin turno abierto no hace nada.
create or replace function app.note_session_cash(p_company uuid, p_account uuid, p_in boolean, p_amount numeric,
                                                 p_reason text, p_counter uuid, p_entry uuid)
returns void language plpgsql set search_path = '' as $$
declare
  v_session uuid := app.money_session(p_company, p_account);
begin
  if v_session is null then
    return;
  end if;
  perform 1 from public.cash_sessions where id = v_session and status = 'abierta' for update;
  if not found then
    perform app.fail('CAJA_CERRADA', 'el turno se cerró mientras se guardaba');
  end if;
  insert into public.cash_movements (company_id, session_id, kind, amount, reason, counter_account_id, ledger_entry_id)
  values (p_company, v_session, case when p_in then 'entrada' else 'salida' end, p_amount, p_reason, p_counter, p_entry);
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Las salidas de dinero revisan que alcance
-- ---------------------------------------------------------------------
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

create or replace function public.register_cash_movement(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_id       uuid := gen_random_uuid();
  v_ses      public.cash_sessions%rowtype;
  v_kind     text := p_payload->>'kind';
  v_amount   numeric := round((p_payload->>'amount')::numeric, 2);
  v_counter  uuid;
  v_money    uuid;
  v_entry    uuid;
  v_in       boolean;
begin
  perform app.require_permission(p_company, 'caja.movimiento');
  v_existing := app.idem_begin(p_company, p_key, 'cash_movement', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  select r.money_account_id into v_money
    from public.cash_sessions s join public.cash_registers r on r.id = s.register_id
   where s.id = (p_payload->>'session_id')::uuid and s.company_id = p_company;
  perform app.lock_money(p_company, array[v_money]);
  -- Un cierre a la vez espera, o cierra antes y este movimiento falla.
  perform 1 from public.cash_sessions where id = (p_payload->>'session_id')::uuid and company_id = p_company for update;
  v_ses := app.open_session(p_company, (p_payload->>'session_id')::uuid);
  if v_kind not in ('entrada', 'salida', 'retiro_boveda') or v_amount is null or v_amount <= 0
     or coalesce(trim(p_payload->>'reason'), '') = '' then
    perform app.fail('MOVIMIENTO_INVALIDO');
  end if;
  v_counter := app.account_id(p_company, coalesce(p_payload->>'account',
                 case v_kind when 'retiro_boveda' then 'boveda' when 'entrada' then 'aportes' else 'gastos_varios' end));
  v_in := v_kind = 'entrada';
  if not v_in then
    perform app.require_money(p_company, v_money, v_amount);
  end if;
  v_entry := app.post_ledger(p_company, app.gt_today(), p_payload->>'reason', 'cash_movement', v_id,
    jsonb_build_array(
      jsonb_build_object('account_id', app.money_ledger_account(p_company, v_money), 'money_account_id', v_money,
                         'debit', case when v_in then v_amount else 0 end,
                         'credit', case when v_in then 0 else v_amount end),
      jsonb_build_object('account_id', v_counter,
                         'debit', case when v_in then 0 else v_amount end,
                         'credit', case when v_in then v_amount else 0 end)));
  insert into public.cash_movements (id, company_id, session_id, kind, amount, reason, counter_account_id,
                                     ledger_entry_id, idempotency_key)
  values (v_id, p_company, v_ses.id, v_kind, v_amount, p_payload->>'reason', v_counter, v_entry, p_key);
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'caja.movimiento', 'cash_movements', v_id::text, null, p_payload);
  return v_id;
end;
$$;

create or replace function public.register_money_movement(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_id       uuid := gen_random_uuid();
  v_reason   text := p_payload->>'reason';
  v_note     text := nullif(trim(coalesce(p_payload->>'note', '')), '');
  v_acc      public.money_accounts%rowtype;
  v_to       public.money_accounts%rowtype;
  v_balance  numeric;
  v_amount   numeric;
  v_dir      text;
  v_counter  uuid;
  v_entry    uuid;
begin
  perform app.require_permission(p_company, 'config.editar');
  v_existing := app.idem_begin(p_company, p_key, 'money_movement', p_payload);
  if v_existing is not null then
    return v_existing;
  end if;
  perform app.assert_period_open(p_company, app.gt_today());

  -- Bloquea la cuenta: dos movimientos a la vez no leen el mismo saldo.
  select * into v_acc from public.money_accounts
   where id = (p_payload->>'account_id')::uuid and company_id = p_company and not archived for update;
  if v_acc.id is null then
    perform app.fail('CUENTA_DINERO_INVALIDA');
  end if;
  select coalesce(sum(debit - credit), 0) into v_balance
    from public.ledger_lines where account_id = v_acc.ledger_account_id and company_id = p_company;

  if v_reason = 'cuadre_inicial' then
    v_amount := round(coalesce((p_payload->>'real_balance')::numeric, -1), 2);
    if v_amount < 0 then
      perform app.fail('MOVIMIENTO_INVALIDO', 'el saldo real no puede ser negativo');
    end if;
    v_amount := v_amount - v_balance;
    v_dir := case when v_amount >= 0 then 'entra' else 'sale' end;
    v_amount := abs(v_amount);
  else
    v_amount := round(coalesce((p_payload->>'amount')::numeric, 0), 2);
    v_dir := case when v_reason in ('aporte_dueno', 'intereses', 'sobrante') then 'entra' else 'sale' end;
  end if;
  if v_amount <= 0 then
    perform app.fail('MOVIMIENTO_INVALIDO', 'el monto tiene que ser mayor a cero');
  end if;
  if v_dir = 'sale' and v_reason <> 'cuadre_inicial' and v_amount > v_balance then
    perform app.fail('SALDO_INSUFICIENTE', v_acc.name);
  end if;

  if v_reason = 'traslado' then
    select * into v_to from public.money_accounts
     where id = (p_payload->>'to_account_id')::uuid and company_id = p_company and not archived;
    if v_to.id is null or v_to.id = v_acc.id then
      perform app.fail('MOVIMIENTO_INVALIDO', 'seleccione a qué otra cuenta pasa el dinero');
    end if;
    v_counter := v_to.ledger_account_id;
  else
    v_counter := app.movement_counter(p_company, v_reason);
    if v_counter is null then
      perform app.fail('MOVIMIENTO_INVALIDO', 'motivo desconocido');
    end if;
  end if;

  v_entry := app.post_ledger(p_company, app.gt_today(),
    'Movimiento de ' || v_acc.name || coalesce(' — ' || v_note, ''), 'money_movement', v_id,
    jsonb_build_array(
      jsonb_build_object('account_id', v_acc.ledger_account_id, 'money_account_id', v_acc.id,
                         'debit', case when v_dir = 'entra' then v_amount else 0 end,
                         'credit', case when v_dir = 'sale' then v_amount else 0 end, 'memo', v_reason),
      jsonb_build_object('account_id', v_counter, 'money_account_id', v_to.id,
                         'debit', case when v_dir = 'sale' then v_amount else 0 end,
                         'credit', case when v_dir = 'entra' then v_amount else 0 end, 'memo', v_reason)));

  insert into public.money_movements (id, company_id, money_account_id, to_account_id, reason, direction, amount, note, ledger_entry_id)
  values (v_id, p_company, v_acc.id, v_to.id, v_reason, v_dir, v_amount, v_note, v_entry);
  -- Con turno abierto, el efectivo que entra o sale del cajón cuenta en el cierre.
  -- El cuadre inicial solo corrige el saldo del libro: no mueve billetes.
  if v_reason <> 'cuadre_inicial' then
    -- Lo guardado de otros días no está en el turno: sacarlo ahora lo descuadraría.
    if v_dir = 'sale' and v_amount > app.session_expected(app.money_session(p_company, v_acc.id)) then
      perform app.fail('TURNO_NO_ALCANZA', v_acc.name);
    end if;
    perform app.note_session_cash(p_company, v_acc.id, v_dir = 'entra', v_amount, coalesce(v_note, 'Movimiento de cuentas'), v_counter, v_entry);
    if v_to.id is not null then
      perform app.note_session_cash(p_company, v_to.id, true, v_amount, coalesce(v_note, 'Traslado de ' || v_acc.name), v_acc.ledger_account_id, v_entry);
    end if;
  end if;
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'dinero.movimiento', 'money_movements', v_id::text,
    jsonb_build_object('saldo', v_balance), p_payload);
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Pedir fondos
-- p_payload = {"money_account_id", "amount", "reason", "supplier_id"?}
-- ---------------------------------------------------------------------
create or replace function public.request_funds(p_company uuid, p_key uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_account  uuid := app.try_uuid(p_payload->>'money_account_id');
  v_supplier uuid := app.try_uuid(p_payload->>'supplier_id');
  v_reason   text := btrim(coalesce(p_payload->>'reason', ''));
  v_amount   numeric;
  v_id       uuid;
begin
  if auth.uid() is null then
    perform app.fail('SIN_SESION');
  end if;
  if not (app.has_permission(p_company, 'pago.registrar') or app.has_permission(p_company, 'caja.movimiento')) then
    perform app.fail('SIN_PERMISO', 'pago.registrar');
  end if;
  if p_key is null then
    perform app.fail('CLAVE_REQUERIDA');
  end if;
  if coalesce(p_payload->>'amount', '') !~ '^[0-9]{1,9}(\.[0-9]{1,2})?$' then
    perform app.fail('PAGO_INVALIDO');
  end if;
  v_amount := round((p_payload->>'amount')::numeric, 2);
  if v_amount <= 0 then
    perform app.fail('PAGO_INVALIDO');
  end if;
  if char_length(v_reason) not between 3 and 200 then
    perform app.fail('MOTIVO_REQUERIDO');
  end if;
  if not exists (select 1 from public.money_accounts
                  where id = v_account and company_id = p_company and not archived and kind in ('efectivo', 'banco')) then
    perform app.fail('CUENTA_DINERO_INVALIDA');
  end if;
  if p_payload->>'supplier_id' is not null
     and not exists (select 1 from public.suppliers where id = v_supplier and company_id = p_company) then
    perform app.fail('PROVEEDOR_INVALIDO');
  end if;
  -- El mismo intento, o el mismo monto para la misma cuenta aún sin responder: una sola solicitud.
  perform pg_advisory_xact_lock(hashtext('evi.fondos'), hashtext(p_company::text || auth.uid()::text));
  select id into v_id from public.approval_requests
   where company_id = p_company and kind = 'fondos' and requested_by = auth.uid()
     and (document_id = p_key
          or (status = 'pendiente' and amount = v_amount and payload->>'money_account_id' = v_account::text))
   order by requested_at desc limit 1;
  if v_id is not null then
    return v_id;
  end if;
  return public.request_approval(p_company, 'fondos', 'funds', p_key,
    jsonb_strip_nulls(jsonb_build_object('money_account_id', v_account, 'supplier_id', v_supplier)),
    v_amount, null, v_reason);
end;
$$;

-- ---------------------------------------------------------------------
-- 4. Entregar los fondos: el Dueño elige de qué cuenta salen. Devuelve el traslado.
-- ---------------------------------------------------------------------
create or replace function public.approve_funds(p_id uuid, p_from uuid, p_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_row   public.approval_requests%rowtype;
  v_from  public.money_accounts%rowtype;
  v_to    public.money_accounts%rowtype;
  v_id    uuid := gen_random_uuid();
  v_memo  text;
  v_entry uuid;
begin
  select * into v_row from public.approval_requests where id = p_id and kind = 'fondos' for update;
  -- Primero el permiso: a quien no es de la empresa no se le dice si la solicitud existe.
  if v_row.id is null or not app.is_company_owner(v_row.company_id) then
    perform app.fail('SOLO_DUENO');
  end if;
  if v_row.status <> 'pendiente' then
    perform app.fail('AUTORIZACION_NO_PENDIENTE');
  end if;
  perform app.assert_period_open(v_row.company_id, app.gt_today());
  perform app.lock_money(v_row.company_id, array[p_from, (v_row.payload->>'money_account_id')::uuid]);
  select * into v_from from public.money_accounts
   where id = p_from and company_id = v_row.company_id and not archived and kind in ('efectivo', 'banco');
  select * into v_to from public.money_accounts
   where id = (v_row.payload->>'money_account_id')::uuid and company_id = v_row.company_id and not archived;
  if v_from.id is null or v_to.id is null or v_from.id = v_to.id then
    perform app.fail('CUENTA_DINERO_INVALIDA');
  end if;
  perform app.require_money(v_row.company_id, v_from.id, v_row.amount);

  v_memo := 'Fondos para ' || v_to.name || ' — ' || coalesce(v_row.reason, '');
  v_entry := app.post_ledger(v_row.company_id, app.gt_today(), v_memo, 'money_movement', v_id, jsonb_build_array(
    jsonb_build_object('account_id', v_to.ledger_account_id, 'money_account_id', v_to.id, 'debit', v_row.amount, 'memo', 'traslado'),
    jsonb_build_object('account_id', v_from.ledger_account_id, 'money_account_id', v_from.id, 'credit', v_row.amount, 'memo', 'traslado')));
  insert into public.money_movements (id, company_id, money_account_id, to_account_id, reason, direction, amount, note, ledger_entry_id)
  values (v_id, v_row.company_id, v_from.id, v_to.id, 'traslado', 'sale', v_row.amount, v_memo, v_entry);
  perform app.note_session_cash(v_row.company_id, v_from.id, false, v_row.amount, v_memo, v_to.ledger_account_id, v_entry);
  perform app.note_session_cash(v_row.company_id, v_to.id, true, v_row.amount, v_memo, v_from.ledger_account_id, v_entry);

  update public.approval_requests
     set status = 'aprobada', decided_by = auth.uid(), decided_at = now(),
         decision_note = nullif(btrim(coalesce(p_note, '')), ''), self_approved = v_row.requested_by = auth.uid()
   where id = v_row.id;
  perform app.audit(v_row.company_id, 'fondos.entregar', 'approval_requests', v_row.id::text,
    jsonb_build_object('status', 'pendiente'),
    jsonb_build_object('status', 'aprobada', 'monto', v_row.amount, 'desde', v_from.name, 'hacia', v_to.name, 'traslado', v_id), p_note);
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Pendientes: la lista dice para qué cuenta es; aprobar pide de dónde sale
-- ---------------------------------------------------------------------
create or replace function public.list_approvals(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_decide boolean;
begin
  if auth.uid() is null or not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO');
  end if;
  v_decide := app.has_permission(p_company, 'autorizacion.decidir');
  return jsonb_build_object('puede_decidir', v_decide, 'lista', coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', r.id, 'tipo', r.kind, 'estado', r.status, 'monto', r.amount, 'porcentaje', r.percent,
             'motivo', r.reason, 'pedida_en', r.requested_at, 'decidida_en', r.decided_at, 'nota', r.decision_note,
             'pidio', coalesce(nullif(up.full_name, ''), 'Alguien del equipo'), 'mia', r.requested_by = auth.uid(),
             'cliente', (select c.name from public.customers c
                          where c.company_id = p_company
                            and c.id = app.try_uuid(r.payload->>'customer_id')),
             'total', r.payload->>'expected_total',
             'cuenta', (select m.name from public.money_accounts m
                         where r.kind = 'fondos' and m.company_id = p_company and m.id = app.try_uuid(r.payload->>'money_account_id')),
             'cuenta_id', case when r.kind = 'fondos' then r.payload->>'money_account_id' end,
             'proveedor', (select s.name from public.suppliers s
                            where s.company_id = p_company and s.id = app.try_uuid(r.payload->>'supplier_id')))
           order by (r.status = 'pendiente') desc, r.requested_at desc)
      from (select * from public.approval_requests a
             where a.company_id = p_company
               and (a.requested_by = auth.uid() or v_decide)
               -- Diferencias de caja y liquidaciones: solo quien supervisa la caja (35).
               and (a.kind not in ('diferencia_caja', 'liquidacion') or app.sees_cash(p_company))
               and (a.status = 'pendiente' or a.requested_at > now() - interval '7 days')
             -- Pendientes primero ANTES del tope: ninguna pendiente se esconde.
             order by (a.status = 'pendiente') desc, a.requested_at desc limit 100) r
      left join public.user_profiles up on up.id = r.requested_by), '[]'::jsonb));
end;
$$;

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
  if v_self and not app.is_company_owner(v_row.company_id) then
    perform app.fail('NO_PUEDE_AUTORIZARSE');
  end if;
  -- Aprobar fondos es trasladar el dinero: se hace con approve_funds.
  if p_approve and v_row.kind = 'fondos' then
    perform app.fail('FONDOS_ELIJA_CUENTA');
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

revoke all on function app.money_session(uuid, uuid) from public, anon, authenticated;
revoke all on function app.money_available(uuid, uuid) from public, anon, authenticated;
revoke all on function app.lock_money(uuid, uuid[]) from public, anon, authenticated;
revoke all on function app.require_money(uuid, uuid, numeric) from public, anon, authenticated;
revoke all on function app.note_session_cash(uuid, uuid, boolean, numeric, text, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.money_account_available(uuid) from public, anon;
grant execute on function public.money_account_available(uuid) to authenticated;
revoke execute on function public.request_funds(uuid, uuid, jsonb) from public, anon;
grant execute on function public.request_funds(uuid, uuid, jsonb) to authenticated;
revoke execute on function public.approve_funds(uuid, uuid, text) from public, anon;
grant execute on function public.approve_funds(uuid, uuid, text) to authenticated;

notify pgrst, 'reload schema';
