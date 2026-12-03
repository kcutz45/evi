-- =====================================================================
-- 24_movimientos_dinero.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Movimientos de dinero con su motivo: cargos del banco,
--            gastos del negocio, aportes y retiros del dueño, intereses,
--            faltantes y sobrantes, traslados entre cuentas (reposición
--            de caja, depósito del cajón al banco) y el cuadre al empezar.
--
-- POR QUÉ EXISTE: Corregir el saldo "porque sí" no le dice nada al
--            contador. Todo cambio en una cuenta de dinero tiene que
--            decir qué pasó; cada motivo cae en su cuenta del libro y
--            queda en money_movements para el reporte del mes.
--
-- REGLAS:
--   - Permiso config.editar (Dueño y Gerente). Leen los movimientos
--     quienes tienen config.editar o reportes.ver (Contador).
--   - Cada motivo entra o sale y tiene su contrapartida (MOTIVOS abajo).
--   - 'traslado' necesita cuenta destino distinta; no es gasto ni ingreso.
--   - 'cuadre_inicial' recibe el saldo real (real_balance) y asienta la
--     diferencia contra capital inicial; solo para empezar con EVI.
--   - Saldo de la cuenta de origen no puede quedar negativo al sacar.
--   - Idempotente por p_key (app.idem_begin / idem_finish).
--
-- DEPENDE DE: 01 a 23 (reemplaza el uso de set_money_account_balance).
-- USADO EN:   services/erp/pagoService.ts
-- =====================================================================

create table if not exists public.money_movements (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies(id),
  money_account_id  uuid not null references public.money_accounts(id),
  to_account_id     uuid references public.money_accounts(id),
  reason            text not null check (reason in ('cuadre_inicial', 'cargo_banco', 'gasto_operativo', 'aporte_dueno',
                      'retiro_dueno', 'intereses', 'faltante', 'sobrante', 'traslado')),
  direction         text not null check (direction in ('entra', 'sale')),
  amount            numeric(14,2) not null check (amount > 0),
  note              text,
  movement_date     date not null default app.gt_today(),
  ledger_entry_id   uuid references public.ledger_entries(id),
  created_by        uuid not null default auth.uid(),
  created_at        timestamptz not null default now()
);

create index if not exists money_movements_company_date_idx on public.money_movements (company_id, movement_date);

alter table public.money_movements enable row level security;
drop policy if exists money_movements_read on public.money_movements;
create policy money_movements_read on public.money_movements for select to authenticated
  using (app.has_permission(company_id, 'config.editar') or app.has_permission(company_id, 'reportes.ver'));
grant select on public.money_movements to authenticated;

-- Cuentas del libro que el arranque no creó: se crean la primera vez que se usan.
create or replace function app.ensure_account(p_company uuid, p_key text, p_code text, p_name text, p_kind text)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_id uuid;
begin
  select id into v_id from public.ledger_accounts where company_id = p_company and system_key = p_key;
  if v_id is null then
    insert into public.ledger_accounts (company_id, code, name, kind, system_key)
    values (p_company, p_code, p_name, p_kind, p_key)
    returning id into v_id;
  end if;
  return v_id;
end;
$$;

-- Contrapartida de cada motivo (null = traslado, va a otra cuenta de dinero).
create or replace function app.movement_counter(p_company uuid, p_reason text)
returns uuid language plpgsql set search_path = '' as $$
begin
  return case p_reason
    when 'cuadre_inicial'  then app.account_id(p_company, 'patrimonio_inicial')
    when 'aporte_dueno'    then app.account_id(p_company, 'aportes')
    when 'gasto_operativo' then app.account_id(p_company, 'gastos_varios')
    when 'faltante'        then app.account_id(p_company, 'diferencias_caja')
    when 'sobrante'        then app.account_id(p_company, 'diferencias_caja')
    when 'cargo_banco'     then app.ensure_account(p_company, 'gastos_bancarios', '6103', 'Cargos bancarios', 'gasto')
    when 'retiro_dueno'    then app.ensure_account(p_company, 'retiros_dueno', '3103', 'Retiros del dueño', 'patrimonio')
    when 'intereses'       then app.ensure_account(p_company, 'otros_ingresos', '4102', 'Otros ingresos', 'ingreso')
    else null
  end;
end;
$$;

-- p_payload = {"account_id","reason","amount"?,"real_balance"?,"to_account_id"?,"note"?}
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
      perform app.fail('MOVIMIENTO_INVALIDO', 'elegí a qué otra cuenta pasa el dinero');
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
  perform app.idem_finish(p_company, p_key, v_id);
  perform app.audit(p_company, 'dinero.movimiento', 'money_movements', v_id::text,
    jsonb_build_object('saldo', v_balance), p_payload);
  return v_id;
end;
$$;

revoke execute on function public.register_money_movement(uuid, uuid, jsonb) from public, anon;
grant execute on function public.register_money_movement(uuid, uuid, jsonb) to authenticated;
-- La corrección sin motivo ya no se usa desde la app.
revoke execute on function public.set_money_account_balance(uuid, uuid, numeric, text) from authenticated;

notify pgrst, 'reload schema';
