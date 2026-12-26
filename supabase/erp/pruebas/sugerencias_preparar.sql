-- =====================================================================
-- pruebas/sugerencias_preparar.sql — DATOS DE PRUEBA (no es una migración)
-- ---------------------------------------------------------------------
-- PROPÓSITO: Hacer que aparezcan sugerencias «Se te está acabando» en
--            Nueva compra y Nuevo pedido (ronda 18), sin inventar
--            compras, ventas ni movimientos.
--
-- CÓMO: a cada producto que ya le compraste a un proveedor (compras
--       confirmadas) le sube el MÍNIMO a «lo que hay + 12». Así queda bajo
--       el mínimo y la recomendación lo sugiere al elegir ese proveedor.
--       Los que hoy tienen 0 salen como «Agotado».
--       No toca existencias, costos, ventas ni la contabilidad.
--
-- DESHACER: correr pruebas/sugerencias_deshacer.sql. Devuelve cada mínimo
--           a como estaba (lo guarda en prueba.minimos_originales).
--
-- Correr en el SQL Editor de Supabase. Cambiá el nombre de la empresa
-- abajo si no es «Deposito Kandy». Se puede correr dos veces: guarda
-- solo el mínimo original de la primera vez.
-- =====================================================================

-- Respaldo en un esquema aparte: la API (anon/authenticated) no lo ve.
create schema if not exists prueba;
revoke all on schema prueba from public, anon, authenticated;
create table if not exists prueba.minimos_originales (
  variant_id uuid primary key,
  min_stock  numeric(14,3) not null
);
-- RLS sin políticas: ningún cliente lo lee aunque alguien expusiera el esquema. El SQL Editor sí.
alter table prueba.minimos_originales enable row level security;

do $$
declare
  v_nombre  constant text := 'Deposito Kandy';   -- ← tu empresa
  v_empresa uuid;
  v_cuantas int;
begin
  select count(*) into v_cuantas from public.companies where name = v_nombre;
  if v_cuantas <> 1 then
    raise exception 'Hay % empresas llamadas «%». Revisá el nombre en v_nombre.', v_cuantas, v_nombre;
  end if;
  select id into v_empresa from public.companies where name = v_nombre;

  -- Productos que alguna vez llegaron en una compra confirmada, con lo que hay hoy en ubicaciones reales.
  create temp table _sugerir on commit drop as
  with comprados as (
    select distinct v.product_id
    from public.purchase_receipt_lines l
    join public.purchase_receipts r on r.id = l.receipt_id
    join public.product_variants v on v.id = l.variant_id
    where r.company_id = v_empresa and r.status = 'confirmada'
  ),
  hay as (
    select v.product_id, coalesce(sum(s.quantity) filter (where s.quantity > 0), 0) as total
    from public.product_variants v
    left join public.stock_levels s on s.variant_id = v.id
    left join public.locations loc on loc.id = s.location_id and loc.kind = 'interna'
    where v.company_id = v_empresa and (s.location_id is null or loc.id is not null)
    group by v.product_id
  )
  -- greatest: si el mínimo ya estaba más alto, se respeta.
  select v.id as variant_id, greatest(v.min_stock, coalesce(h.total, 0) + 12) as nuevo_minimo
  from comprados c
  join public.product_variants v on v.product_id = c.product_id and not v.archived
  left join hay h on h.product_id = c.product_id;

  insert into prueba.minimos_originales (variant_id, min_stock)
  select s.variant_id, v.min_stock
  from _sugerir s join public.product_variants v on v.id = s.variant_id
  on conflict (variant_id) do nothing;

  update public.product_variants v
  set min_stock = s.nuevo_minimo
  from _sugerir s
  where v.id = s.variant_id;

  get diagnostics v_cuantas = row_count;
  raise notice 'Listo: % variantes quedaron bajo el mínimo.', v_cuantas;
end $$;

-- Qué vas a ver, por proveedor (según su compra más reciente de cada producto).
select sup.name as proveedor, count(distinct v.product_id) as productos_que_le_comprás
from public.purchase_receipt_lines l
join public.purchase_receipts r on r.id = l.receipt_id and r.status = 'confirmada'
join public.product_variants v on v.id = l.variant_id
join prueba.minimos_originales o on o.variant_id = v.id
left join public.suppliers sup on sup.id = r.supplier_id
group by sup.name
order by 2 desc;
