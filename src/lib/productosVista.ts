/**
 * productosVista.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Orden y textos de los productos que Vender muestra a la vista.
 *
 * POR QUÉ EXISTE: Lo que no se puede vender hoy (sin existencia) va al
 *            final; lo que no tiene precio no se muestra.
 *
 * DEPENDE DE: lib/lineasMadre.ts, lib/catalogo.ts, lib/formatCurrency.ts
 * USADO EN:   services/erp/productosVistaService.ts, components/erp/vender/ProductosVista.tsx
 * ---------------------------------------------------------------
 */
import { nombrePresentable } from '@/lib/catalogo';
import { formatCurrency } from '@/lib/formatCurrency';
import { existenciaTotal, precioDesde } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';

export function ordenarVista(productos: ProductoMadre[], ids: string[]): ProductoMadre[] {
  const lugar = new Map(ids.map((id, i) => [id, i]));
  return productos
    .filter((p) => precioDesde(p) !== null)
    .sort((a, b) => Number(existenciaTotal(a) <= 0) - Number(existenciaTotal(b) <= 0)
      || (lugar.get(a.productoId) ?? 0) - (lugar.get(b.productoId) ?? 0));
}

// «Q1.00 · Tableta»: el precio de la presentación más pequeña que tiene precio.
export function precioVista(p: ProductoMadre): string {
  const d = precioDesde(p);
  return d ? `${formatCurrency(d.precio)} · ${nombrePresentable(d.presentacion)}` : 'Sin precio';
}

// Unidades de cada producto en el ticket (3 blísteres + 5 tabletas = 35).
export function cuantosLleva(grupos: { producto: ProductoMadre; lineas: { cantidad: number; presentacion: { factor: number } }[] }[]): Record<string, number> {
  return Object.fromEntries(grupos.map((g) => [g.producto.productoId, g.lineas.reduce((a, l) => a + l.cantidad * l.presentacion.factor, 0)]));
}
