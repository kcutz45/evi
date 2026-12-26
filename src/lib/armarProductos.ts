/**
 * armarProductos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Junta las filas sueltas del catálogo (productos,
 *            variantes, presentaciones, códigos y precios) en la lista
 *            de Producto que pintan las pantallas.
 *
 * POR QUÉ EXISTE: Supabase las devuelve en 5 consultas planas; unirlas
 *            es una función pura que se prueba sin la base.
 *
 * DEPENDE DE: types/catalogo.ts
 * USADO EN:   services/erp/productoService.ts
 * ---------------------------------------------------------------
 */
import type {
  BarcodeRow,
  PresentationRow,
  PriceRow,
  Producto,
  ProductRow,
  ProductVariantRow,
} from '@/types/catalogo';

// Las consultas no piden company_id: ya vienen filtradas por empresa.
type SinEmpresa<R> = Omit<R, 'company_id'>;

interface FilasCatalogo {
  productos: ProductRow[];
  variantes: SinEmpresa<ProductVariantRow>[];
  presentaciones: SinEmpresa<PresentationRow>[];
  codigos: SinEmpresa<BarcodeRow>[];
  precios: Omit<PriceRow, 'company_id' | 'valid_from'>[];
  // Lista "Público" (la principal): su precio es el que se muestra.
  listaPrincipal: string | null;
}

function agrupar<T>(filas: T[], clave: (fila: T) => string): Map<string, T[]> {
  const mapa = new Map<string, T[]>();
  filas.forEach((fila) => {
    const k = clave(fila);
    mapa.set(k, [...(mapa.get(k) ?? []), fila]);
  });
  return mapa;
}

export function armarProductos(filas: FilasCatalogo): Producto[] {
  const presPorProducto = agrupar(filas.presentaciones, (p) => p.product_id);
  const codigosPorPres = agrupar(filas.codigos, (c) => c.presentation_id);
  const precioPorPres = new Map(
    filas.precios
      .filter((p) => p.price_list_id === filas.listaPrincipal && p.variant_id === null)
      .map((p) => [p.presentation_id, Number(p.price)]),
  );
  // La primera variante de cada producto (sin talla ni color hay una sola).
  const variantePorProducto = new Map<string, SinEmpresa<ProductVariantRow>>();
  filas.variantes.forEach((v) => { if (!variantePorProducto.has(v.product_id)) variantePorProducto.set(v.product_id, v); });
  const saboresPorProducto = agrupar(filas.variantes.filter((v) => !v.archived), (v) => v.product_id);

  return filas.productos.map((p) => ({
    id: p.id,
    nombre: p.name,
    marca: p.brand,
    categoriaId: p.category_id,
    tipo: p.kind,
    unidad: p.base_unit,
    sku: variantePorProducto.get(p.id)?.sku ?? '',
    variantId: variantePorProducto.get(p.id)?.id ?? '',
    sabores: (saboresPorProducto.get(p.id) ?? []).map((v) => ({ id: v.id, nombre: v.name, sku: v.sku })),
    minimo: Number(variantePorProducto.get(p.id)?.min_stock ?? 0),
    vence: p.controls_expiry,
    archivado: p.archived,
    receta: p.sale_condition === 'receta',
    presentaciones: (presPorProducto.get(p.id) ?? []).map((x) => ({
      id: x.id,
      nombre: x.name,
      factor: Number(x.factor),
      codigos: (codigosPorPres.get(x.id) ?? []).map((c) => c.code),
      codigosDetalle: (codigosPorPres.get(x.id) ?? []).map((c) => ({ id: c.id, codigo: c.code, interno: c.is_internal, varianteId: c.variant_id })),
      precio: precioPorPres.get(x.id) ?? null,
      vendible: x.sellable,
    })),
  }));
}
