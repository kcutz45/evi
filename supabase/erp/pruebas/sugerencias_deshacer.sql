-- =====================================================================
-- pruebas/sugerencias_deshacer.sql — deshace sugerencias_preparar.sql
-- ---------------------------------------------------------------------
-- Devuelve cada mínimo a como estaba antes de la prueba y borra el
-- respaldo. Si cambiaste a mano un mínimo durante la prueba, también
-- vuelve al valor de antes.
-- =====================================================================

update public.product_variants v
set min_stock = o.min_stock
from prueba.minimos_originales o
where v.id = o.variant_id;

drop schema prueba cascade;
