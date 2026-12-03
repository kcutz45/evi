-- =====================================================================
-- 23_corregir_saldo.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Corregir el saldo de una cuenta de dinero (Cajón, banco,
--            caja chica) al monto que hay de verdad hoy.
--
-- POR QUÉ EXISTE: El Cajón lo crea el arranque en Q0; si se paga de
--            contado antes de anotar el efectivo que ya había, su saldo
--            queda negativo. Al empezar a usar EVI se cuenta lo que hay y
--            se corrige una vez. El arqueo diario de caja (con sus
--            sobrantes y faltantes) viene después, en el módulo Caja.
--
-- REGLAS:
--   - Permiso config.editar (Dueño y Gerente).
--   - p_real >= 0. Se asienta solo la diferencia contra el libro:
--     sube → debe la cuenta, haber patrimonio_inicial;
--     baja → haber la cuenta, debe patrimonio_inicial.
--   - Queda en la bitácora con el saldo de antes y el de después.
--
-- DEPENDE DE: 01 a 22.
-- USADO EN:   services/erp/pagoService.ts
-- =====================================================================

create or replace function public.set_money_account_balance(p_company uuid, p_account uuid, p_real numeric, p_note text)
returns numeric language plpgsql security definer set search_path = '' as $$
declare
  v_acc    public.money_accounts%rowtype;
  v_real   numeric := round(coalesce(p_real, -1), 2);
  v_before numeric;
  v_diff   numeric;
  v_note   text := nullif(trim(coalesce(p_note, '')), '');
begin
  perform app.require_permission(p_company, 'config.editar');
  -- Bloquea la cuenta: dos correcciones a la vez no se suman dos veces.
  select * into v_acc from public.money_accounts
   where id = p_account and company_id = p_company and not archived for update;
  if v_acc.id is null then
    perform app.fail('CUENTA_DINERO_INVALIDA');
  end if;
  if v_real < 0 then
    perform app.fail('CUENTA_INVALIDA', 'el saldo real no puede ser negativo');
  end if;

  select coalesce(sum(debit - credit), 0) into v_before
    from public.ledger_lines where account_id = v_acc.ledger_account_id and company_id = p_company;
  v_diff := v_real - v_before;
  if v_diff = 0 then
    return 0;
  end if;

  perform app.post_ledger(p_company, app.gt_today(),
    'Saldo corregido de ' || v_acc.name || coalesce(' — ' || v_note, ''), 'money_account', v_acc.id,
    jsonb_build_array(
      jsonb_build_object('account_id', v_acc.ledger_account_id, 'money_account_id', v_acc.id,
                         'debit', greatest(v_diff, 0), 'credit', greatest(-v_diff, 0)),
      jsonb_build_object('account', 'patrimonio_inicial',
                         'debit', greatest(-v_diff, 0), 'credit', greatest(v_diff, 0))));
  perform app.audit(p_company, 'config.saldo', 'money_accounts', v_acc.id::text,
    jsonb_build_object('saldo', v_before), jsonb_build_object('saldo', v_real, 'nota', v_note));
  return v_diff;
end;
$$;

revoke execute on function public.set_money_account_balance(uuid, uuid, numeric, text) from public, anon;
grant execute on function public.set_money_account_balance(uuid, uuid, numeric, text) to authenticated;

notify pgrst, 'reload schema';
