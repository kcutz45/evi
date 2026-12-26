-- =====================================================================
-- 42_resumen_turno_a_ciegas.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: El resumen del turno abierto (cash_session_summary →
--            app.session_report) deja de mandarle a quien no supervisa
--            el turno el total vendido y las ventas que no puede leer:
--   1. Sin detalle (quien abrió el turno y no es el Dueño, o el cajero que
--      cobra en la caja de otro), «total» llega en null.
--   2. Sin detalle, «lista», «ventas» y «anuladas» cuentan solo las ventas
--      que esa persona puede leer: todas si abrió el turno, si no solo las
--      que registró ella (la misma regla de app.cash_row_visible, 35).
--
-- POR QUÉ EXISTE: Revisión de la décima ronda (16-dic-2026). El cajero
--            veía «Q695.60 vendido en el turno» y la venta de otra persona
--            en «Turno actual», pero el Registro de ventas (que lee la
--            tabla con RLS) le salía vacío. Con todo en efectivo, fondo +
--            vendido es el esperado del cierre a ciegas. La pantalla ya lo
--            escondía, pero el dato seguía llegando en la respuesta.
--
-- REGLAS:
--   - Con detalle (Dueño de la empresa, o quien cuadra y no abrió el
--     turno) no cambia nada.
--   - Solo redefine app.session_report de 31_punto_venta.sql. Si se vuelve
--     a correr 31, correr este otra vez.
--   - Se puede volver a correr.
-- =====================================================================

create or replace function app.session_report(p_session public.cash_sessions, p_detail boolean)
returns jsonb language sql stable set search_path = '' as $$
  with visibles as (
    select s.* from public.sales s
     where s.cash_session_id = p_session.id and s.status in ('confirmada', 'anulada')
       and (p_detail or p_session.opened_by = (select auth.uid()) or s.created_by = (select auth.uid()))
  )
  select jsonb_build_object(
    'id', p_session.id, 'abierto_en', p_session.opened_at,
    'abierto_por_mi', p_session.opened_by = (select auth.uid()),
    'ventas', (select count(*) from visibles where status = 'confirmada'),
    'total', case when p_detail then (select coalesce(sum(total), 0) from visibles where status = 'confirmada') end,
    'anuladas', (select count(*) from visibles where status = 'anulada'),
    'detalle', case when p_detail then app.session_detail(p_session) end,
    'lista', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', v.id, 'numero', v.number, 'hora', v.confirmed_at, 'cliente', v.customer_name,
               'total', v.total, 'estado', v.status,
               'formas', case when not p_detail then '[]'::jsonb else
                           (select coalesce(jsonb_agg(distinct p.method), '[]'::jsonb)
                              from public.payment_allocations a
                              join public.payments p on p.id = a.payment_id
                             where a.sale_id = v.id) end)
             order by v.confirmed_at desc)
        from (select * from visibles order by confirmed_at desc limit 200) v), '[]'::jsonb));
$$;

-- Solo la llaman funciones de la base (cash_session_summary), nunca la API.
revoke execute on function app.session_report(public.cash_sessions, boolean) from public, anon, authenticated;
