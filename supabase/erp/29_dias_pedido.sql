-- =====================================================================
-- 29_dias_pedido.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Cómo y cuándo se le pide a cada proveedor, para armar el
--            calendario de pedidos: qué pedir hoy y qué llega esta semana.
--
-- POR QUÉ EXISTE: docs/ERP_PEDIDOS.md, paso A. El preventista pasa ciertos
--            días y el camión entrega después; a otros se les escribe; al
--            mercado se va. Sin esto, el dueño lo lleva de memoria.
--
-- REGLAS:
--   - order_mode: 'preventista' (pasa a tomar el pedido), 'mensaje' (se
--     le llama o escribe) o 'mercado' (se va a comprar, sin pedido).
--   - order_days: días de la semana en que se pide (ISO: 1 lunes … 7
--     domingo). Vacío = sin día fijo (no sale en el calendario).
--   - delivery_lag: cuántos días después del pedido llega (0 = el mismo
--     día; en el mercado siempre 0).
--   - every_weeks: 1 = cada semana; 2 a 4 = cada tantas semanas, contando
--     desde cycle_start (un lunes de una semana en que sí toca).
--   - Son datos maestros: la app los escribe directo con el permiso
--     proveedores.editar (como el resto del proveedor, 12_seguridad.sql).
--
-- DEPENDE DE: 01 a 28.
-- USADO EN:   services/erp/compraService.ts, lib/calendarioPedidos.ts
-- =====================================================================

alter table public.suppliers
  add column if not exists order_mode text not null default 'mensaje'
    check (order_mode in ('preventista', 'mensaje', 'mercado')),
  add column if not exists order_days smallint[] not null default '{}'
    check (order_days <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  add column if not exists delivery_lag smallint not null default 1
    check (delivery_lag between 0 and 14),
  add column if not exists every_weeks smallint not null default 1
    check (every_weeks between 1 and 4),
  add column if not exists cycle_start date;

-- Cada 2 o más semanas necesita saber desde qué lunes contar.
alter table public.suppliers drop constraint if exists suppliers_cycle_check;
alter table public.suppliers add constraint suppliers_cycle_check
  check (every_weeks = 1 or (cycle_start is not null and extract(isodow from cycle_start) = 1));

grant update (order_mode, order_days, delivery_lag, every_weeks, cycle_start) on public.suppliers to authenticated;

notify pgrst, 'reload schema';
