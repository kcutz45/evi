-- =====================================================================
-- 22_cuentas_dinero.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Crear cuentas de dinero nuevas (cuenta del banco, caja
--            chica) con su cuenta propia en el libro, su saldo inicial
--            opcional, y leer el saldo de cada una.
--
-- POR QUÉ EXISTE: El arranque solo crea el «Cajón». Para pagarle a un
--            proveedor por transferencia o cheque hace falta la cuenta
--            del banco; si se pagara «desde el Cajón» el arqueo de caja
--            no cuadraría. Cada cuenta de dinero apunta a una cuenta del
--            libro única, por eso se crean juntas en una sola función.
--
-- REGLAS:
--   - Permiso config.editar (Dueño y Gerente).
--   - kind 'banco' cuelga de 1102 Bancos (110201, 110202…); 'efectivo'
--     cuelga de 1101 Caja (110101…).
--   - Saldo inicial > 0: asiento debe la cuenta nueva, haber
--     patrimonio_inicial (lo que ya había en el banco al empezar).
--   - Nombre repetido en la empresa → CUENTA_DUPLICADA.
--
-- DEPENDE DE: 01 a 21.
-- USADO EN:   services/erp/pagoService.ts
-- =====================================================================

-- p_payload = {"name","kind":"banco"|"efectivo","bank_name"?,"last4"?,"opening_balance"?}
create or replace function public.create_money_account(p_company uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_name    text := trim(coalesce(p_payload->>'name', ''));
  v_kind    text := coalesce(p_payload->>'kind', 'banco');
  v_last4   text := nullif(trim(coalesce(p_payload->>'last4', '')), '');
  v_opening numeric := round(coalesce((p_payload->>'opening_balance')::numeric, 0), 2);
  v_parent  public.ledger_accounts%rowtype;
  v_next    int;
  v_ledger  uuid;
  v_id      uuid;
begin
  perform app.require_permission(p_company, 'config.editar');
  if v_name = '' or v_kind not in ('banco', 'efectivo') then
    perform app.fail('CUENTA_INVALIDA', 'falta el nombre');
  end if;
  if v_last4 is not null and v_last4 !~ '^[0-9]{4}$' then
    perform app.fail('CUENTA_INVALIDA', 'los últimos 4 números de la cuenta');
  end if;
  if v_opening < 0 then
    perform app.fail('CUENTA_INVALIDA', 'el saldo inicial no puede ser negativo');
  end if;

  select * into v_parent from public.ledger_accounts
   where company_id = p_company and system_key = case v_kind when 'banco' then 'bancos' else 'caja' end;
  -- Bloquea al padre: dos cuentas creadas a la vez no toman el mismo código.
  perform 1 from public.ledger_accounts where id = v_parent.id for update;
  select coalesce(max(right(code, 2)::int), 0) + 1 into v_next
    from public.ledger_accounts where company_id = p_company and parent_id = v_parent.id and code ~ '^[0-9]{6}$';
  if v_next > 99 then
    perform app.fail('CUENTA_INVALIDA', 'ya hay demasiadas cuentas de este tipo');
  end if;

  begin
    insert into public.ledger_accounts (company_id, code, name, kind, parent_id)
    values (p_company, v_parent.code || lpad(v_next::text, 2, '0'), v_name, 'activo', v_parent.id)
    returning id into v_ledger;
    insert into public.money_accounts (company_id, name, kind, bank_name, account_number_last4, ledger_account_id)
    values (p_company, v_name, v_kind, nullif(trim(coalesce(p_payload->>'bank_name', '')), ''), v_last4, v_ledger)
    returning id into v_id;
  exception when unique_violation then
    perform app.fail('CUENTA_DUPLICADA', v_name);
  end;

  perform app.post_ledger(p_company, app.gt_today(), 'Saldo inicial de ' || v_name, 'money_account', v_id,
    jsonb_build_array(
      jsonb_build_object('account_id', v_ledger, 'debit', v_opening, 'money_account_id', v_id),
      jsonb_build_object('account', 'patrimonio_inicial', 'credit', v_opening)));
  perform app.audit(p_company, 'config.cuenta', 'money_accounts', v_id::text, null, p_payload);
  return v_id;
end;
$$;

-- Saldo de cada cuenta de dinero, sacado del libro (debe − haber).
create or replace function public.money_account_balances(p_company uuid)
returns table (money_account_id uuid, balance numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_permission(p_company, 'config.editar');
  return query
    select m.id, coalesce(sum(l.debit - l.credit), 0)::numeric
      from public.money_accounts m
      left join public.ledger_lines l on l.account_id = m.ledger_account_id and l.company_id = p_company
     where m.company_id = p_company
     group by m.id;
end;
$$;

revoke execute on function public.create_money_account(uuid, jsonb) from public, anon;
grant execute on function public.create_money_account(uuid, jsonb) to authenticated;
revoke execute on function public.money_account_balances(uuid) from public, anon;
grant execute on function public.money_account_balances(uuid) to authenticated;

notify pgrst, 'reload schema';
