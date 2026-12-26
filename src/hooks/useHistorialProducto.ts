/**
 * useHistorialProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las compras y los cambios de precio de un producto.
 *
 * POR QUÉ EXISTE: Cada pestaña de la ficha carga lo suyo al abrirse; así
 *            el producto aparece de inmediato.
 *
 * DEPENDE DE: hooks/useAsyncData.ts, services/erp/historialProductoService.ts
 * USADO EN:   components/erp/productos/ficha/ComprasFicha.tsx,
 *             components/erp/productos/ficha/HistorialPrecios.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { listarCambiosPrecio, listarComprasProducto } from '@/services/erp/historialProductoService';
import type { CambioPrecio, CompraProducto } from '@/types/historialProducto';
import { useAsyncData } from './useAsyncData';

export function useComprasProducto(companyId: string, variantes: string[]) {
  return useAsyncData<CompraProducto[]>(() => listarComprasProducto(companyId, variantes), [], `${companyId}|${variantes.join(',')}`);
}

// version: cambia al guardar un precio, para que el historial lo incluya.
export function useCambiosPrecio(companyId: string, presentaciones: string[], version: string) {
  return useAsyncData<CambioPrecio[]>(() => listarCambiosPrecio(companyId, presentaciones), [], `${companyId}|${presentaciones.join(',')}|${version}`);
}
