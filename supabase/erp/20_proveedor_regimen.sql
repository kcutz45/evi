-- =====================================================================
-- 20_proveedor_regimen.sql — EVI ERP
-- ---------------------------------------------------------------------
-- PROPÓSITO: Anotar si el proveedor es pequeño contribuyente (su factura
--            no trae IVA que se pueda descontar) o régimen general.
--
-- POR QUÉ EXISTE: En la recepción, bodega anota el costo como viene en
--            el papel, con IVA. La app lo guarda sin IVA (el costo real
--            del inventario) solo si el proveedor es régimen general; al
--            pequeño contribuyente el IVA no se le recupera y todo es
--            costo. Así la factura cuadra sola con la recepción.
--
-- REGLAS:
--   - tax_regime: 'general' (por defecto) o 'pequeno'.
--   - Se cambia como los demás datos del proveedor (proveedores.editar).
--
-- DEPENDE DE: 04_terceros_precios.sql, 12_seguridad.sql
-- USADO EN:   services/erp/compraService.ts, lib/recepcion.ts
-- =====================================================================

alter table public.suppliers
  add column if not exists tax_regime text not null default 'general'
  check (tax_regime in ('general', 'pequeno'));

grant update (tax_regime) on public.suppliers to authenticated;

notify pgrst, 'reload schema';
