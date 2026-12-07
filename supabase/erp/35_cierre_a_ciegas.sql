-- =====================================================================
-- 35_cierre_a_ciegas.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Cierre de caja a ciegas de verdad, cerrado en la base y no
--            solo en la pantalla. Quien no supervisa la caja (cajero,
--            vendedor, bodeguero):
--   1. al cerrar recibe solo «Caja cerrada» y lo que contó: ni el
--      efectivo esperado ni la diferencia;
--   2. ve solo las ventas y devoluciones del turno abierto que abrió él
--      (y lo que él mismo registró en ese turno);
--   3. no lee directo pagos ni movimientos de efectivo: las formas de
--      pago le llegan sin montos (sale_payment_methods) y los pagos de
--      un ticket, de una venta a la vez (sale_ticket_payments). Así no
--      basta una consulta para sumar el efectivo del turno;
--   4. no ve turnos cerrados, sus conteos, el libro contable, las
--      liquidaciones del día, los gastos pagados del cajón ni las
--      autorizaciones de diferencia de caja.
--
-- POR QUÉ EXISTE: Decidido con el dueño (7-dic-2026, docs/ERP_PROGRESO.md):
--            «solo Caja cerrada», «solo las ventas de su turno abierto» y
--            «cerrado en la base de datos». Hasta aquí 12_seguridad.sql
--            daba lectura de todo a cualquier miembro, y close_cash_session
--            devolvía esperado y diferencia: con la consola del navegador
--            el cajero podía saber cuánto debía contar.
--
-- REGLAS:
--   - Supervisa la caja: Dueño de la empresa, o permiso caja.cuadrar
--     (Gerente) o reportes.ver (Contador, Regente). Ve todo, como antes.
--   - Las RPC security definer (confirm_sale, cash_session_summary,
--     reportes) no cambian: el dueño de la función no pasa por RLS.
--   - El total vendido del turno (todas las formas de pago) lo sigue
--     viendo el cajero en cash_session_summary; lo que no ve es el
--     efectivo esperado ni la diferencia.
--   - Límite conocido (aceptado): el cajero ve cada venta de su turno con
--     su total y forma de pago, y el ticket trae lo cobrado; pidiéndolos
--     uno por uno podría rearmar el efectivo cobrado. No ve movimientos
--     de efectivo ni el esperado. El control es que no sea inmediato ni
--     se vea en pantalla; la diferencia la decide quien cuadra.
--   - Re-ejecutable.
--
-- DEPENDE DE: 01 a 34 (12_seguridad.sql crea las políticas que aquí se
--             reemplazan; 31_punto_venta.sql, app.is_company_owner).
-- USADO EN:   services/erp/cajaService.ts (close_cash_session),
--             services/erp/historialCajaService.ts (sale_payment_methods),
--             services/erp/ticketService.ts (sale_ticket_payments).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Quién supervisa la caja y qué fila de dinero ve cada quien
-- ---------------------------------------------------------------------
-- Una sola consulta: las políticas la llaman en cada fila.
create or replace function app.sees_cash(p_company uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.is_owner() or exists (
    select 1
      from public.company_members m
      left join public.role_permissions rp
        on rp.role_code = m.role_code and rp.permission_code in ('caja.cuadrar', 'reportes.ver')
     where m.company_id = p_company and m.user_id = (select auth.uid()) and m.active
       and (m.valid_until is null or m.valid_until > now())
       and (m.role_code = 'dueno' or rp.permission_code is not null));
$$;

-- Una venta, pago, devolución o movimiento de caja se ve si se supervisa
-- la caja, o si es del turno ABIERTO que abrió uno mismo, o si uno lo
-- registró y el turno sigue abierto (un vendedor que cobra en la caja de
-- otro). Sin turno (crédito, borrador): solo quien lo creó.
create or replace function app.cash_row_visible(p_company uuid, p_session uuid, p_created_by uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (p_session is null and p_created_by = (select auth.uid()))
      or exists (
           select 1 from public.cash_sessions s
            where s.id = p_session and s.company_id = p_company and s.status = 'abierta'
              and (s.opened_by = (select auth.uid()) or p_created_by = (select auth.uid())))
      or app.sees_cash(p_company);
$$;

create index if not exists cash_sessions_open_by_idx
  on public.cash_sessions (company_id, opened_by) where status = 'abierta';

-- Las políticas las evalúa el usuario: tiene que poder ejecutarlas.
revoke all on function app.sees_cash(uuid) from public, anon;
revoke all on function app.cash_row_visible(uuid, uuid, uuid) from public, anon;
grant execute on function app.sees_cash(uuid) to authenticated;
grant execute on function app.cash_row_visible(uuid, uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 2. Lectura: ventas, devoluciones, pagos y movimientos
-- ---------------------------------------------------------------------
drop policy if exists sales_read on public.sales;
create policy sales_read on public.sales for select to authenticated
  using (app.is_member(company_id) and app.cash_row_visible(company_id, cash_session_id, created_by));

-- Las hijas se ven si se ve la venta (la subconsulta ya pasa por RLS).
drop policy if exists sale_lines_read on public.sale_lines;
create policy sale_lines_read on public.sale_lines for select to authenticated
  using (exists (select 1 from public.sales p where p.id = sale_id));

drop policy if exists sale_line_components_read on public.sale_line_components;
create policy sale_line_components_read on public.sale_line_components for select to authenticated
  using (exists (select 1 from public.sale_lines sl where sl.id = sale_line_id));

-- Con los pagos del turno se suma el efectivo: el cajero no los lee directo.
-- Un cobro fuera de caja (sin turno) lo ve quien lo registró.
drop policy if exists payments_read on public.payments;
create policy payments_read on public.payments for select to authenticated
  using (app.is_member(company_id)
         and (app.sees_cash(company_id) or (cash_session_id is null and created_by = (select auth.uid()))));

drop policy if exists payment_allocations_read on public.payment_allocations;
create policy payment_allocations_read on public.payment_allocations for select to authenticated
  using (exists (select 1 from public.payments p where p.id = payment_id));

-- Devoluciones en efectivo salen del cajón: misma regla que las ventas.
drop policy if exists sale_returns_read on public.sale_returns;
create policy sale_returns_read on public.sale_returns for select to authenticated
  using (app.is_member(company_id) and app.cash_row_visible(company_id, cash_session_id, created_by));

drop policy if exists sale_return_lines_read on public.sale_return_lines;
create policy sale_return_lines_read on public.sale_return_lines for select to authenticated
  using (exists (select 1 from public.sale_returns p where p.id = return_id));

drop policy if exists cash_movements_read on public.cash_movements;
create policy cash_movements_read on public.cash_movements for select to authenticated
  using (app.is_member(company_id) and app.sees_cash(company_id));

-- Gastos pagados del cajón y ventas divididas del turno: misma idea.
drop policy if exists expenses_read on public.expenses;
create policy expenses_read on public.expenses for select to authenticated
  using (app.is_member(company_id) and (cash_session_id is null or app.sees_cash(company_id)));

-- El reparto de un gasto se ve si se ve el gasto (12 lo abría por membresía);
-- la empresa que recibe la parte la ve si supervisa su propia caja.
drop policy if exists expense_shares_read on public.expense_shares;
create policy expense_shares_read on public.expense_shares for select to authenticated
  using (exists (select 1 from public.expenses e where e.id = expense_id)
         or (app.is_member(company_id) and app.sees_cash(company_id)));

drop policy if exists sale_groups_read on public.sale_groups;
create policy sale_groups_read on public.sale_groups for select to authenticated
  using (app.is_member(origin_company_id)
         and (cash_session_id is null or app.cash_row_visible(origin_company_id, cash_session_id, created_by)));

-- ---------------------------------------------------------------------
-- 3. Turnos y conteos: el cajero solo ve su turno abierto (sin esperado:
--    expected_amount se llena al cerrar, y cerrado ya no lo ve).
-- ---------------------------------------------------------------------
drop policy if exists cash_sessions_read on public.cash_sessions;
create policy cash_sessions_read on public.cash_sessions for select to authenticated
  using (app.is_member(company_id)
         and (app.sees_cash(company_id) or (status = 'abierta' and opened_by = (select auth.uid()))));

drop policy if exists cash_counts_read on public.cash_counts;
create policy cash_counts_read on public.cash_counts for select to authenticated
  using (exists (select 1 from public.cash_sessions s where s.id = session_id));

-- ---------------------------------------------------------------------
-- 4. Libro contable y autorizaciones de diferencia
--    El saldo del Cajón sale del libro: solo quien supervisa la caja.
-- ---------------------------------------------------------------------
drop policy if exists ledger_entries_read on public.ledger_entries;
create policy ledger_entries_read on public.ledger_entries for select to authenticated
  using (app.is_member(company_id) and app.sees_cash(company_id));

drop policy if exists ledger_lines_read on public.ledger_lines;
create policy ledger_lines_read on public.ledger_lines for select to authenticated
  using (app.is_member(company_id) and app.sees_cash(company_id));

-- Liquidación del día (granos): trae efectivo esperado y diferencia.
drop policy if exists day_settlements_read on public.day_settlements;
create policy day_settlements_read on public.day_settlements for select to authenticated
  using (app.is_member(company_id) and app.sees_cash(company_id));

drop policy if exists approval_requests_read on public.approval_requests;
create policy approval_requests_read on public.approval_requests for select to authenticated
  using (app.is_member(company_id) and (kind <> 'diferencia_caja' or app.sees_cash(company_id)));

-- ---------------------------------------------------------------------
-- 5. Formas de pago sin montos (registro) y pagos de un ticket
-- ---------------------------------------------------------------------
create or replace function public.sale_payment_methods(p_company uuid, p_sales uuid[])
returns table (sale_id uuid, methods text[])
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO');
  end if;
  if coalesce(cardinality(p_sales), 0) > 200 then
    perform app.fail('DEMASIADAS_VENTAS');
  end if;
  return query
    select s.id, array_agg(distinct p.method order by p.method)
      from public.sales s
      join public.payment_allocations a on a.sale_id = s.id
      join public.payments p on p.id = a.payment_id
     where s.company_id = p_company and s.id = any(p_sales)
       and app.cash_row_visible(s.company_id, s.cash_session_id, s.created_by)
     group by s.id;
end;
$$;

-- Una venta a la vez: para reimprimir su ticket con lo que se cobró.
create or replace function public.sale_ticket_payments(p_company uuid, p_sale uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_sale public.sales%rowtype;
begin
  select * into v_sale from public.sales where id = p_sale and company_id = p_company;
  if v_sale.id is null or not app.is_member(p_company)
     or not app.cash_row_visible(p_company, v_sale.cash_session_id, v_sale.created_by) then
    perform app.fail('VENTA_NO_VISIBLE');
  end if;
  return jsonb_build_object(
    'asignaciones', coalesce((
      select jsonb_agg(jsonb_build_object('id', a.id, 'payment_id', a.payment_id, 'sale_id', a.sale_id, 'amount', a.amount))
        from public.payment_allocations a where a.sale_id = p_sale), '[]'::jsonb),
    'pagos', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'company_id', p.company_id, 'method', p.method,
                                          'reference', p.reference, 'amount', p.amount, 'status', p.status))
        from public.payments p
       where p.company_id = p_company
         and p.id in (select a.payment_id from public.payment_allocations a where a.sale_id = p_sale)), '[]'::jsonb));
end;
$$;

revoke execute on function public.sale_payment_methods(uuid, uuid[]) from public, anon;
grant execute on function public.sale_payment_methods(uuid, uuid[]) to authenticated;
revoke execute on function public.sale_ticket_payments(uuid, uuid) from public, anon;
grant execute on function public.sale_ticket_payments(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 6. Cerrar caja: quien no supervisa recibe solo lo que contó
-- ---------------------------------------------------------------------
create or replace function public.close_cash_session(p_company uuid, p_session uuid, p_denominations jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_counted  numeric := app.denominations_total(p_denominations);
  v_expected numeric;
begin
  perform app.require_permission(p_company, 'caja.cerrar');
  perform 1 from public.cash_sessions where id = p_session and company_id = p_company and status = 'abierta' for update;
  if not found then
    perform app.fail('CAJA_CERRADA');
  end if;
  v_expected := app.session_expected(p_session);
  insert into public.cash_counts (session_id, kind, denominations, total)
  values (p_session, 'cierre', p_denominations, v_counted);
  update public.cash_sessions
     set status = 'cerrada', closed_by = auth.uid(), closed_at = now(),
         expected_amount = v_expected, counted_amount = v_counted
   where id = p_session;
  perform app.audit(p_company, 'caja.cerrar', 'cash_sessions', p_session::text, null,
                    jsonb_build_object('esperado', v_expected, 'contado', v_counted));
  -- A ciegas: el resultado lo ve quien cuadra, no quien contó.
  if not app.sees_cash(p_company) then
    return jsonb_build_object('contado', v_counted);
  end if;
  return jsonb_build_object('esperado', v_expected, 'contado', v_counted, 'diferencia', v_counted - v_expected);
end;
$$;

revoke execute on function public.close_cash_session(uuid, uuid, jsonb) from public, anon;
grant execute on function public.close_cash_session(uuid, uuid, jsonb) to authenticated;

notify pgrst, 'reload schema';
