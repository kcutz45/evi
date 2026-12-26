-- =====================================================================
-- 49_reporte_negocio.sql — Reporte para decidir: horarios, margen, categorías
-- ---------------------------------------------------------------------
-- PROPÓSITO: business_report: de un período, a qué hora y qué día se vende
--            más, qué productos y categorías se mueven y cuánto dejan, qué
--            mercadería no se vendió, cada cuánto compran los clientes y
--            cada cuánto se le compra a los proveedores.
--
-- POR QUÉ EXISTE: El dueño pidió (26-dic-2026) reportes que no repitan el
--            Panel y que digan en qué invertir. Solo lee; con reportes.ver.
--
-- DEPENDE DE: 02, 03, 04, 06, 07, 20 (tablas), 09 (require_permission)
-- USADO EN:   src/services/erp/reporteNegocioService.ts
-- Se puede correr más de una vez.
-- =====================================================================

create or replace function public.business_report(p_company uuid, p_desde date, p_hasta date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_dias int := p_hasta - p_desde + 1;
begin
  perform app.require_permission(p_company, 'reportes.ver');
  if p_desde is null or p_hasta is null or p_hasta < p_desde or p_hasta - p_desde > 366 then
    perform app.fail('PERIODO_INVALIDO', p_desde || ' a ' || p_hasta);
  end if;

  return (
    with conf as (
      select s.id, s.business_date, s.total, s.cost_total, s.customer_id,
             extract(isodow from s.business_date)::int as dia,
             extract(hour from s.confirmed_at at time zone 'America/Guatemala')::int as hora
        from public.sales s
       where s.company_id = p_company and s.status = 'confirmada'
         and s.business_date between p_desde and p_hasta
    ), antes as (
      select coalesce(sum(s.total), 0) as total, coalesce(sum(s.cost_total), 0) as costo, count(*) as ventas
        from public.sales s
       where s.company_id = p_company and s.status = 'confirmada'
         and s.business_date between p_desde - v_dias and p_desde - 1
    ), lineas as (
      select pr.id as producto_id, sl.sale_id, c.business_date, sl.base_qty, sl.line_total,
             sl.base_qty * sl.unit_cost as costo
        from public.sale_lines sl
        join conf c on c.id = sl.sale_id
        join public.presentations p on p.id = sl.presentation_id
        join public.products pr on pr.id = p.product_id
    ), existe as (
      select v.product_id, sum(vc.qty_on_hand) as cantidad, sum(vc.qty_on_hand * vc.avg_cost) as valor
        from public.variant_costs vc
        join public.product_variants v on v.id = vc.variant_id
       where vc.company_id = p_company
       group by v.product_id
    ), vendidos as (
      select l.producto_id, sum(l.base_qty) as unidades, sum(l.line_total) as total, round(sum(l.costo), 2) as costo,
             count(distinct l.sale_id) as ventas, count(distinct l.business_date) as dias
        from lineas l group by l.producto_id
    )
    select jsonb_build_object(
      'desde', p_desde, 'hasta', p_hasta, 'dias', v_dias,
      'total', (select coalesce(sum(total), 0) from conf),
      'costo', (select coalesce(sum(cost_total), 0) from conf),
      'ventas', (select count(*) from conf),
      'antes', (select jsonb_build_object('total', total, 'costo', costo, 'ventas', ventas) from antes),
      'horarios', coalesce((
        select jsonb_agg(jsonb_build_object('dia', t.dia, 'hora', t.hora, 'total', t.total, 'ventas', t.ventas) order by t.dia, t.hora)
          from (select dia, hora, sum(total) as total, count(*) as ventas
                  from conf where hora is not null group by dia, hora) t), '[]'::jsonb),
      'categorias', coalesce((
        select jsonb_agg(jsonb_build_object('categoria', t.nombre, 'total', t.total, 'costo', t.costo, 'ventas', t.ventas) order by t.total desc)
          from (select coalesce(ca.name, 'Sin categoría') as nombre, sum(l.line_total) as total,
                       round(sum(l.costo), 2) as costo, count(distinct l.sale_id) as ventas
                  from lineas l
                  join public.products pr on pr.id = l.producto_id
                  left join public.categories ca on ca.id = pr.category_id
                 group by ca.id, ca.name) t), '[]'::jsonb),
      'productos', coalesce((
        select jsonb_agg(jsonb_build_object('id', t.producto_id, 'producto', t.name, 'categoria', t.categoria, 'unidad', t.unidad,
                                            'unidades', t.unidades, 'total', t.total, 'costo', t.costo, 'ventas', t.ventas,
                                            'dias', t.dias, 'existencia', t.existencia) order by t.total desc)
          from (select ve.*, pr.name, coalesce(ca.name, 'Sin categoría') as categoria, lower(u.name) as unidad,
                       coalesce(e.cantidad, 0) as existencia
                  from vendidos ve
                  join public.products pr on pr.id = ve.producto_id
                  join public.units u on u.code = pr.base_unit
                  left join public.categories ca on ca.id = pr.category_id
                  left join existe e on e.product_id = pr.id
                 order by ve.total desc limit 200) t), '[]'::jsonb),
      'sin_venta', coalesce((
        select jsonb_agg(jsonb_build_object('id', t.id, 'producto', t.name, 'unidad', t.unidad, 'existencia', t.cantidad,
                                            'valor', t.valor) order by t.valor desc)
          from (select pr.id, pr.name, lower(u.name) as unidad, e.cantidad, round(e.valor, 2) as valor
                  from existe e
                  join public.products pr on pr.id = e.product_id
                  join public.units u on u.code = pr.base_unit
                 where e.cantidad > 0 and not pr.archived
                   and not exists (select 1 from vendidos ve where ve.producto_id = pr.id)
                 order by e.valor desc limit 50) t), '[]'::jsonb),
      'clientes', coalesce((
        select jsonb_agg(jsonb_build_object('id', t.id, 'nombre', t.name, 'veces', t.veces, 'total', t.total,
                                            'primera', t.primera, 'ultima', t.ultima) order by t.veces desc, t.total desc)
          from (select cu.id, cu.name, count(*) as veces, sum(c.total) as total,
                       min(c.business_date) as primera, max(c.business_date) as ultima
                  from conf c join public.customers cu on cu.id = c.customer_id
                 where not (cu.nit = 'CF' and lower(trim(cu.name)) = 'consumidor final')
                 group by cu.id, cu.name order by count(*) desc, sum(c.total) desc limit 10) t), '[]'::jsonb),
      'proveedores', coalesce((
        select jsonb_agg(jsonb_build_object('id', t.id, 'nombre', t.name, 'veces', t.veces, 'total', t.total,
                                            'primera', t.primera, 'ultima', t.ultima) order by t.veces desc, t.total desc)
          from (select su.id, su.name, count(distinct r.id) as veces,
                       -- El costo se guarda sin IVA; al proveedor general se le paga con IVA.
                       round(coalesce(sum(rl.quantity * rl.unit_cost), 0) * case when su.tax_regime = 'general' then 1.12 else 1 end, 2) as total,
                       min(r.business_date) as primera, max(r.business_date) as ultima
                  from public.purchase_receipts r
                  join public.suppliers su on su.id = r.supplier_id
                  left join public.purchase_receipt_lines rl on rl.receipt_id = r.id
                 where r.company_id = p_company and r.status = 'confirmada'
                   and r.business_date between p_desde and p_hasta
                 group by su.id, su.name, su.tax_regime order by count(distinct r.id) desc limit 10) t), '[]'::jsonb))
  );
end;
$$;

revoke execute on function public.business_report(uuid, date, date) from public, anon;
grant execute on function public.business_report(uuid, date, date) to authenticated;

notify pgrst, 'reload schema';
