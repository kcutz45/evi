/**
 * listaProductosVisual.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Helpers puros para presentar la lista de productos de
 *            forma homogénea: capitalización uniforme de presentaciones
 *            y resumen inteligente de precios.
 *
 * POR QUÉ EXISTE: Los datos del catálogo combinan «CAJA», «Caja» o
 *            «Media Docena» y los productos tienen de 1 a 7 precios;
 *            resumir sin cambiar datos mantiene las filas parejas.
 *
 * DEPENDE DE: lib/formatCurrency.ts, types/catalogo.ts
 * USADO EN:   components/erp/productos/*
 * ---------------------------------------------------------------
 */
import { nombrePresentable } from '@/lib/catalogo';
import { formatCurrency } from '@/lib/formatCurrency';
import type { PresentacionProducto, Producto } from '@/types/catalogo';

export interface ResumenPreciosProducto {
  principal: PresentacionProducto | null;
  mayorista: PresentacionProducto | null;
  precioMin: number | null;
  totalPresentaciones: number;
  conPrecio: number;
  sinPrecio: number;
  etiquetaPrincipal: string;
  detalle: string | null;
}

const UNIDADES_COMPACTAS = new Set(['ml', 'l', 'lt', 'g', 'kg', 'mg', 'lb', 'oz', 'cm', 'm', 'cc']);

// Normaliza palabras («CAJA» → «Caja», «MEDIA DOCENA» → «Media docena») preservando unidades técnicas.
export function normalizarNombrePresentacion(texto: string): string {
  const limpio = nombrePresentable(texto).replace(/\s+/g, ' ');
  if (!limpio) return '';
  const palabras = limpio.split(' ');
  return palabras
    .map((palabra, idx) => {
      const lower = palabra.toLowerCase();
      if (UNIDADES_COMPACTAS.has(lower)) return lower;
      if (idx === 0) return lower.charAt(0).toUpperCase() + lower.slice(1);
      return lower;
    })
    .join(' ');
}

export function ordenPresentaciones(presentaciones: PresentacionProducto[]): PresentacionProducto[] {
  return [...presentaciones].sort((a, b) => a.factor - b.factor);
}

function construirEtiquetaPrecio(
  principal: PresentacionProducto | null,
  conPrecio: number,
  totalPresentaciones: number,
  sinPrecio: number,
  precioMin: number | null,
): { etiquetaPrincipal: string; detalle: string | null } {
  if (conPrecio === 0 || precioMin === null) {
    return {
      etiquetaPrincipal: 'Sin precio',
      detalle: totalPresentaciones > 1 ? `${totalPresentaciones} presentaciones` : null,
    };
  }
  if (conPrecio === 1 && principal?.precio !== null && principal !== null) {
    return {
      etiquetaPrincipal: formatCurrency(principal.precio),
      detalle: sinPrecio > 0 ? `${conPrecio} de ${totalPresentaciones} con precio` : normalizarNombrePresentacion(principal.nombre),
    };
  }
  return {
    etiquetaPrincipal: `Desde ${formatCurrency(precioMin)}`,
    detalle: sinPrecio > 0 ? `${conPrecio} de ${totalPresentaciones} con precio` : `${conPrecio} precios`,
  };
}

export function resumenPrecios(producto: Producto): ResumenPreciosProducto {
  const ordenadas = ordenPresentaciones(producto.presentaciones);
  const conPrecioLista = ordenadas.filter((p): p is PresentacionProducto & { precio: number } => p.precio !== null);
  const base = ordenadas.find((p) => p.factor === 1) ?? ordenadas[0] ?? null;
  const principal = (base && base.precio !== null ? base : conPrecioLista[0]) ?? null;
  const mayoristaLista = conPrecioLista.filter((p) => p.factor > 1);
  const mayorista = mayoristaLista[mayoristaLista.length - 1] ?? null;
  const precioMin = conPrecioLista.reduce<number | null>(
    (min, item) => (min === null || item.precio < min ? item.precio : min),
    null,
  );
  const sinPrecio = ordenadas.length - conPrecioLista.length;
  const textos = construirEtiquetaPrecio(principal, conPrecioLista.length, ordenadas.length, sinPrecio, precioMin);
  return {
    principal,
    mayorista: conPrecioLista.length === 0 ? null : mayorista,
    precioMin,
    totalPresentaciones: ordenadas.length,
    conPrecio: conPrecioLista.length,
    sinPrecio,
    ...textos,
  };
}
