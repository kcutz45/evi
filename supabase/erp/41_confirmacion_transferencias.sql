-- =====================================================================
-- 41_confirmacion_transferencias.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Cola manual para confirmar transferencias y depósitos que
--            entran (Entrega 1B de Caja):
--   1. Toda transferencia o depósito de un cliente (venta o abono) nace
--      «por confirmar» (trigger; no cambia confirm_sale ni
--      register_customer_payment).
--   2. Quien supervisa la caja ve la cola: lo que falta confirmar y lo
--      que ya se revisó en los últimos 60 días (transfer_queue).
--   3. Lo marca «llegó» o «no llegó», con nota; «no llegó» pide motivo y
--      se puede corregir a «llegó» si cae tarde (verify_transfer).
--
-- POR QUÉ EXISTE: Decidido con el dueño (11-dic-2026): primero una cola
--            manual. El Dueño o el gerente miran la alerta del banco en su
--            Gmail o en la app del banco y la confirman aquí. Antes, una
--            transferencia anotada en la venta se daba por cobrada aunque
--            nunca hubiera llegado. Leer Gmail solo queda para después.
--
-- REGLAS:
--   - Confirmar no mueve dinero: el pago ya está en el libro desde la
--     venta o el abono. Es una revisión, con quién y cuándo.
--   - «No llegó» tampoco mueve dinero: queda marcado para que el Dueño
--     decida (anular la venta mientras el turno esté abierto, o cobrarle
--     al cliente). Pasarlo a deuda del cliente solo es otra entrega.
--   - «Llegó» es final. «No llegó» se puede cambiar a «llegó».
--   - Ve y marca quien ve la caja (app.sees_cash: Dueño, gerente,
--     contador, o quien tenga caja.cuadrar o reportes.ver). El cajero no.
--   - Los pagos anulados salen de la cola. Al correr este archivo, solo lo
--     de los últimos 60 días entra a la cola; lo anterior queda fuera.
--   - Re-ejecutable.
--
-- DEPENDE DE: 01 a 40 (06 payments; 09 fail/audit; 37 sees_cash).
-- USADO EN:   services/erp/transferenciaService.ts
-- =====================================================================

alter table public.payments
  add column if not exists verification text
    check (verification in ('por_confirmar', 'confirmada', 'no_llego')),
  add column if not exists verified_by uuid,
  add column if not exists verified_at timestamptz,
  add column if not exists verification_note text;

-- La cola: transferencias y depósitos que entran, por empresa y fecha.
create index if not exists payments_verification_idx
  on public.payments (company_id, verification, created_at)
  where verification is not null;

-- ---------------------------------------------------------------------
-- 1. Nace «por confirmar». BEFORE INSERT: no pisa un valor que ya venga.
-- ---------------------------------------------------------------------
create or replace function app.payments_verification_default()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.direction = 'entrante' and new.method in ('transferencia', 'deposito') then
    new.verification := coalesce(new.verification, 'por_confirmar');
  else
    new.verification := null;
  end if;
  return new;
end;
$$;

drop trigger if exists payments_verification_default on public.payments;
create trigger payments_verification_default
  before insert on public.payments
  for each row execute function app.payments_verification_default();

-- Lo que entró en los últimos 60 días también se revisa; lo más viejo
-- queda fuera de la cola (null) para no llenarla de meses atrás.
update public.payments
   set verification = 'por_confirmar'
 where verification is null and direction = 'entrante' and status = 'confirmado'
   and method in ('transferencia', 'deposito')
   and created_at > now() - interval '60 days';

-- ---------------------------------------------------------------------
-- 2. La cola
-- ---------------------------------------------------------------------
create or replace function app.require_cash_viewer(p_company uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    perform app.fail('SIN_SESION');
  end if;
  if not app.sees_cash(p_company) then
    perform app.fail('SIN_PERMISO', 'caja.cuadrar');
  end if;
end;
$$;

-- Todo lo pendiente, sin tope (nada se esconde), y lo revisado de 60 días, hasta 200.
create or replace function public.transfer_queue(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_cash_viewer(p_company);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', p.id, 'estado', p.verification, 'monto', p.amount, 'forma', p.method,
             'referencia', p.reference, 'cuenta', ma.name, 'creado_en', p.created_at,
             'cliente', c.name,
             'ventas', (select coalesce(jsonb_agg(s.number order by s.number), '[]'::jsonb)
                          from public.payment_allocations a join public.sales s on s.id = a.sale_id
                         where a.payment_id = p.id and s.number is not null),
             -- El pago de una venta comparte el asiento de la venta (10, sale_post);
             -- un abono tiene asiento propio.
             'es_abono', not exists (select 1 from public.payment_allocations a join public.sales s on s.id = a.sale_id
                                      where a.payment_id = p.id and s.ledger_entry_id = p.ledger_entry_id),
             'cobro', coalesce(nullif(uc.full_name, ''), 'Alguien del equipo'),
             'revisado_por', nullif(uv.full_name, ''), 'revisado_en', p.verified_at,
             'nota', p.verification_note)
           order by (p.verification = 'por_confirmar') desc, p.created_at)
      from (select * from public.payments x
             where x.company_id = p_company and x.status = 'confirmado' and x.verification = 'por_confirmar'
            union all
            (select * from public.payments x
              where x.company_id = p_company and x.status = 'confirmado'
                and x.verification in ('confirmada', 'no_llego') and x.verified_at > now() - interval '60 days'
              order by x.verified_at desc
              limit 200)) p
      join public.money_accounts ma on ma.id = p.money_account_id
      left join public.customers c on c.id = p.customer_id
      left join public.user_profiles uc on uc.id = p.created_by
      left join public.user_profiles uv on uv.id = p.verified_by), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Marcar: p_result = 'confirmada' | 'no_llego'
-- ---------------------------------------------------------------------
create or replace function public.verify_transfer(p_company uuid, p_payment uuid, p_result text, p_note text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_pay  public.payments%rowtype;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  perform app.require_cash_viewer(p_company);
  if p_result is null or p_result not in ('confirmada', 'no_llego') then
    perform app.fail('ESTADO_INVALIDO');
  end if;
  if p_result = 'no_llego' and char_length(coalesce(v_note, '')) < 5 then
    perform app.fail('MOTIVO_REQUERIDO', 'contá qué viste en el banco');
  end if;
  if char_length(coalesce(v_note, '')) > 300 then
    perform app.fail('NOTA_LARGA');
  end if;
  select * into v_pay from public.payments
   where id = p_payment and company_id = p_company and verification is not null
     for update;
  if v_pay.id is null then
    perform app.fail('PAGO_INVALIDO');
  end if;
  if v_pay.status <> 'confirmado' then
    perform app.fail('PAGO_YA_ANULADO');
  end if;
  -- Doble toque o dos personas a la vez: lo mismo otra vez no es error.
  if v_pay.verification = p_result then
    return p_result;
  end if;
  if v_pay.verification = 'confirmada' then
    perform app.fail('YA_CONFIRMADA', 'esta transferencia ya se dio por recibida');
  end if;

  update public.payments
     set verification = p_result, verified_by = auth.uid(), verified_at = now(), verification_note = v_note
   where id = v_pay.id;
  perform app.audit(p_company, 'transferencia.' || p_result, 'payments', v_pay.id::text,
    jsonb_build_object('verificacion', v_pay.verification, 'monto', v_pay.amount),
    jsonb_build_object('verificacion', p_result), v_note);
  return p_result;
end;
$$;

revoke all on function app.payments_verification_default() from public, anon, authenticated;
revoke all on function app.require_cash_viewer(uuid) from public, anon, authenticated;
revoke execute on function public.transfer_queue(uuid) from public, anon;
grant execute on function public.transfer_queue(uuid) to authenticated;
revoke execute on function public.verify_transfer(uuid, uuid, text, text) from public, anon;
grant execute on function public.verify_transfer(uuid, uuid, text, text) to authenticated;

notify pgrst, 'reload schema';
