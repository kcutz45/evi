-- =====================================================================
-- 43_panel_hoy.sql — El Panel de inicio se vuelve «Hoy»
-- ---------------------------------------------------------------------
-- PROPÓSITO: Una sola consulta que arma lo que cada persona necesita ver
--            al entrar: cuánto se vendió hoy, qué se está vendiendo, cómo
--            va el mes, y la lista de lo que hay que hacer hoy (pedidos
--            que llegan, productos bajo el mínimo, cobros vencidos,
--            facturas por pagar, turno de caja).
--
-- POR QUÉ EXISTE: El cliente pidió (17-dic-2026) que el Panel deje de ser
--            una lista de módulos y diga «qué vas a hacer hoy». Cada parte
--            sale solo si el rol tiene el permiso que la respalda:
--              ventas   → reportes.ver (Dueño, Gerente, Contador, Regente)
--              mínimos  → compra.pedir
--              pedidos  → compra.recibir
--              cobros   → cobro.registrar
--              pagos    → pago.registrar
--              turno    → caja.abrir (solo el turno propio, sin montos:
--                         el cajero cierra a ciegas, ver 35 y 42)
--
-- DEPENDE DE: 01 (gt_today), 09 (is_member, has_permission), 02, 03,
--             05, 06, 07 (tablas que lee)
-- USADO EN:   src/services/erp/panelService.ts
-- Se puede correr más de una vez.
-- =====================================================================

-- Ventas confirmadas: hoy, ayer a esta misma hora, el mes y lo más vendido.
create or replace function app.panel_sales(p_company uuid, p_hoy date)
returns jsonb language sql stable security definer set search_path = '' as $$
  with conf as (
    select s.id, s.business_date, s.total,
           (s.confirmed_at at time zone 'America/Guatemala')::time as hora
      from public.sales s
     where s.company_id = p_company and s.status = 'confirmada'
       and s.business_date between (date_trunc('month', p_hoy) - interval '1 month')::date and p_hoy
  ), limites as (
    select date_trunc('month', p_hoy)::date as mes,
           (date_trunc('month', p_hoy) - interval '1 month')::date as mes_ant,
           -- Mismo día del mes pasado (o su último día, si el mes pasado fue más corto).
           least((date_trunc('month', p_hoy) - interval '1 month')::date + (extract(day from p_hoy)::int - 1),
                 (date_trunc('month', p_hoy) - interval '1 day')::date) as corte_ant,
           (now() at time zone 'America/Guatemala')::time as ahora
  )
  select jsonb_build_object(
    'hoy', (select coalesce(sum(total), 0) from conf where business_date = p_hoy),
    'ventas_hoy', (select count(*) from conf where business_date = p_hoy),
    'ayer_a_esta_hora', (select coalesce(sum(c.total), 0) from conf c, limites l
                          where c.business_date = p_hoy - 1 and c.hora <= l.ahora),
    'mes', (select coalesce(sum(c.total), 0) from conf c, limites l where c.business_date >= l.mes),
    'mes_anterior_a_la_fecha', (select coalesce(sum(c.total), 0) from conf c, limites l
                                 where c.business_date between l.mes_ant and l.corte_ant),
    'dias', (select jsonb_agg(jsonb_build_object('fecha', d::date,
                      'total', coalesce((select sum(total) from conf where business_date = d::date), 0)) order by d)
               from limites l, generate_series(l.mes, p_hoy, interval '1 day') d),
    'top', coalesce((
      select jsonb_agg(jsonb_build_object('producto', t.nombre, 'unidades', t.unidades,
                                          'unidad', t.unidad, 'total', t.total) order by t.total desc)
        from (select pr.name as nombre, lower(u.name) as unidad,
                     sum(sl.base_qty) as unidades, sum(sl.line_total) as total
                from public.sale_lines sl
                join conf c on c.id = sl.sale_id and c.business_date = p_hoy
                join public.presentations p on p.id = sl.presentation_id
                join public.products pr on pr.id = p.product_id
                join public.units u on u.code = pr.base_unit
               group by pr.id, pr.name, u.name
               order by sum(sl.line_total) desc
               limit 5) t), '[]'::jsonb));
$$;

-- Lo que hay que hacer hoy, según los permisos de quien pregunta.
create or replace function app.panel_tasks(p_company uuid, p_hoy date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v jsonb := '{}'::jsonb;
begin
  if app.has_permission(p_company, 'compra.pedir') then
    -- Por producto, como la pantalla de Inventario (lib/inventario.ts): todos los
    -- sabores suman y se comparan con el mínimo de la primera variante creada;
    -- los servicios no llevan existencia.
    v := v || jsonb_build_object('bajo_minimo', (
      select count(*) from (
        select pr.id,
               (select pv0.min_stock from public.product_variants pv0
                 where pv0.product_id = pr.id order by pv0.created_at limit 1) as minimo,
               (select coalesce(sum(sl.quantity), 0)
                  from public.product_variants pv
                  join public.stock_levels sl on sl.variant_id = pv.id and sl.company_id = p_company and sl.quantity > 0
                  join public.locations lo on lo.id = sl.location_id and lo.kind = 'interna' and not lo.archived
                 where pv.product_id = pr.id) as existencia
          from public.products pr
         where pr.company_id = p_company and not pr.archived and pr.kind <> 'servicio') x
       where x.minimo > 0 and x.existencia < x.minimo));
  end if;

  if app.has_permission(p_company, 'compra.recibir') then
    v := v || (select jsonb_build_object(
                 'pedidos_hoy', count(*) filter (where expected_date = p_hoy),
                 'pedidos_atrasados', count(*) filter (where expected_date < p_hoy),
                 'pedidos_en_camino', count(*))
                 from public.purchase_orders
                where company_id = p_company and status in ('confirmada', 'recibida_parcial'));
  end if;

  if app.has_permission(p_company, 'cobro.registrar') then
    v := v || (select jsonb_build_object(
                 'cobros_vencidos', count(distinct customer_id),
                 'cobros_vencidos_monto', coalesce(sum(total - amount_paid), 0))
                 from public.sales
                where company_id = p_company and status = 'confirmada' and is_credit
                  and payment_status <> 'pagada' and due_date < p_hoy);
  end if;

  if app.has_permission(p_company, 'pago.registrar') then
    v := v || (select jsonb_build_object(
                 'pagos_semana', count(*),
                 'pagos_semana_monto', coalesce(sum(total - amount_paid), 0),
                 'pagos_vencidos', count(*) filter (where due_date < p_hoy))
                 from public.supplier_invoices
                where company_id = p_company and status = 'confirmada'
                  and payment_status <> 'pagada' and due_date <= p_hoy + 7);
  end if;

  if app.has_permission(p_company, 'caja.abrir') then
    -- Solo si tiene turno abierto y desde cuándo: sin montos (cierre a ciegas).
    v := v || jsonb_build_object('turno_abierto_desde', (
      select min(cs.opened_at) from public.cash_sessions cs
       where cs.company_id = p_company and cs.status = 'abierta' and cs.opened_by = auth.uid()));
  end if;
  return v;
end;
$$;

create or replace function public.today_panel(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_hoy date := app.gt_today();
begin
  if auth.uid() is null then
    perform app.fail('SIN_SESION');
  end if;
  if not app.is_member(p_company) then
    perform app.fail('SIN_PERMISO', 'empresa');
  end if;
  return jsonb_build_object(
    'fecha', v_hoy,
    'ventas', case when app.has_permission(p_company, 'reportes.ver')
                   then app.panel_sales(p_company, v_hoy) end,
    'tareas', app.panel_tasks(p_company, v_hoy));
end;
$$;

revoke execute on function app.panel_sales(uuid, date) from public, anon, authenticated;
revoke execute on function app.panel_tasks(uuid, date) from public, anon, authenticated;
revoke execute on function public.today_panel(uuid) from public, anon;
grant execute on function public.today_panel(uuid) to authenticated;

notify pgrst, 'reload schema';
