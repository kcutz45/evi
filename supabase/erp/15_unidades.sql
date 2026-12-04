-- =====================================================================
-- 15_unidades.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Unidades de medida para todo tipo de negocio: conteo,
--            peso, volumen, longitud, área y tiempo, con un orden fijo
--            para mostrarlas (la más usada primero).
--
-- POR QUÉ EXISTE: Pedido del dueño el 2 de diciembre de 2026 al probar
--            "Nuevo producto": las 9 unidades de 13_arranque no alcanzan
--            para ferretería, telas, bebidas, servicios… Se puede correr
--            más de una vez (actualiza nombres y orden).
--
-- DEPENDE DE: 02_catalogo.sql, 13_arranque.sql
-- USADO EN:   paso "Qué es" de Nuevo producto (lista de unidades).
-- =====================================================================

alter table public.units drop constraint if exists units_kind_check;
alter table public.units add constraint units_kind_check
  check (kind in ('conteo', 'peso', 'volumen', 'longitud', 'area', 'tiempo'));
alter table public.units add column if not exists sort_order smallint not null default 100;

insert into public.units (code, name, kind, decimals, sort_order) values
  -- Conteo: lo que se cuenta entero.
  ('unidad', 'Unidad', 'conteo', 0, 1),
  ('pieza', 'Pieza', 'conteo', 0, 2),
  ('par', 'Par', 'conteo', 0, 3),
  ('juego', 'Juego', 'conteo', 0, 4),
  ('paquete', 'Paquete', 'conteo', 0, 5),
  ('bolsa', 'Bolsa', 'conteo', 0, 6),
  ('caja', 'Caja', 'conteo', 0, 7),
  ('botella', 'Botella', 'conteo', 0, 8),
  ('lata', 'Lata', 'conteo', 0, 9),
  ('frasco', 'Frasco', 'conteo', 0, 10),
  ('sobre', 'Sobre', 'conteo', 0, 11),
  ('tubo', 'Tubo', 'conteo', 0, 12),
  ('rollo', 'Rollo', 'conteo', 0, 13),
  ('pliego', 'Pliego', 'conteo', 0, 14),
  ('tableta', 'Tableta', 'conteo', 0, 15),
  ('capsula', 'Cápsula', 'conteo', 0, 16),
  ('ampolla', 'Ampolla', 'conteo', 0, 17),
  -- Peso: se vende pesado (granos, carnes, dulces a granel).
  ('libra', 'Libra', 'peso', 3, 1),
  ('onza', 'Onza', 'peso', 2, 2),
  ('kilogramo', 'Kilogramo', 'peso', 3, 3),
  ('gramo', 'Gramo', 'peso', 0, 4),
  ('arroba', 'Arroba (25 lb)', 'peso', 3, 5),
  ('quintal', 'Quintal (100 lb)', 'peso', 3, 6),
  -- Volumen: líquidos a granel.
  ('litro', 'Litro', 'volumen', 3, 1),
  ('mililitro', 'Mililitro', 'volumen', 0, 2),
  ('galon', 'Galón', 'volumen', 3, 3),
  ('onza_liquida', 'Onza líquida', 'volumen', 2, 4),
  -- Longitud: telas, cables, mangueras, lazos.
  ('metro', 'Metro', 'longitud', 2, 1),
  ('centimetro', 'Centímetro', 'longitud', 0, 2),
  ('yarda', 'Yarda', 'longitud', 2, 3),
  ('pie', 'Pie', 'longitud', 2, 4),
  ('pulgada', 'Pulgada', 'longitud', 2, 5),
  -- Área: pisos, vidrio, terrenos.
  ('metro_cuadrado', 'Metro cuadrado', 'area', 2, 1),
  ('vara_cuadrada', 'Vara cuadrada', 'area', 2, 2),
  -- Tiempo: servicios que se cobran por tiempo.
  ('hora', 'Hora', 'tiempo', 2, 1),
  ('dia', 'Día', 'tiempo', 0, 2),
  ('mes', 'Mes', 'tiempo', 0, 3)
on conflict (code) do update
  set name = excluded.name, kind = excluded.kind, decimals = excluded.decimals, sort_order = excluded.sort_order;
