-- =====================================================================
-- 44_reporte_ventas.sql — Reporte de ventas por día o por mes
-- ---------------------------------------------------------------------
-- PROPÓSITO: Lo que el dueño quiere ver de sus ventas en un período:
--            cuánto se vendió, cuántas ventas, ganancia, anuladas, por
--            hora (un día) o por día (un mes), y el ranking de productos.
--
-- POR QUÉ EXISTE: El cliente pidió (17-dic-2026) separar «cuánto se vendió
--            en el día, qué se está vendiendo, cómo viene el mes» del
--            reporte para el contador (IVA, libro de compras, saldos),
--            que «no le interesa». Solo con reportes.ver.
--
-- DEPENDE DE: 01 (gt_today), 09 (require_permission), 02, 07 (tablas)
-- USADO EN:   src/services/erp/reporteService.ts
-- Se puede correr más de una vez.
-- =====================================================================

create or replace function public.sales_report(p_company uuid, p_desde date, p_hasta date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_permission(p_company, 'reportes.ver');
  if p_desde is null or p_hasta is null or p_hasta < p_desde or p_hasta - p_desde > 366 then
    perform app.fail('PERIODO_INVALIDO', p_desde || ' a ' || p_hasta);
  end if;

  return (
    with conf as (
      select s.id, s.business_date, s.total, s.cost_total,
             extract(hour from s.confirmed_at at time zone 'America/Guatemala')::int as hora
        from public.sales s
       where s.company_id = p_company and s.status = 'confirmada'
         and s.business_date between p_desde and p_hasta
    )
    select jsonb_build_object(
      'desde', p_desde, 'hasta', p_hasta,
      'total', (select coalesce(sum(total), 0) from conf),
      'costo', (select coalesce(sum(cost_total), 0) from conf),
      'ventas', (select count(*) from conf),
      'anuladas', (select count(*) from public.sales
                    where company_id = p_company and status = 'anulada'
                      and business_date between p_desde and p_hasta),
      'por_dia', (select jsonb_agg(jsonb_build_object('fecha', d::date,
                          'total', coalesce((select sum(total) from conf where business_date = d::date), 0),
                          'ventas', (select count(*) from conf where business_date = d::date)) order by d)
                    from generate_series(p_desde, p_hasta, interval '1 day') d),
      'por_hora', (select jsonb_agg(jsonb_build_object('hora', h,
                           'total', coalesce((select sum(total) from conf where hora = h), 0)) order by h)
                     from generate_series(0, 23) h),
      'productos', coalesce((
        select jsonb_agg(jsonb_build_object('producto', t.nombre, 'unidad', t.unidad, 'unidades', t.unidades,
                                            'total', t.total, 'costo', t.costo) order by t.total desc)
          from (select pr.name as nombre, lower(u.name) as unidad,
                       sum(sl.base_qty) as unidades, sum(sl.line_total) as total,
                       round(sum(sl.base_qty * sl.unit_cost), 2) as costo
                  from public.sale_lines sl
                  join conf c on c.id = sl.sale_id
                  join public.presentations p on p.id = sl.presentation_id
                  join public.products pr on pr.id = p.product_id
                  join public.units u on u.code = pr.base_unit
                 group by pr.id, pr.name, u.name
                 order by sum(sl.line_total) desc
                 limit 50) t), '[]'::jsonb))
  );
end;
$$;

revoke execute on function public.sales_report(uuid, date, date) from public, anon;
grant execute on function public.sales_report(uuid, date, date) to authenticated;

notify pgrst, 'reload schema';
