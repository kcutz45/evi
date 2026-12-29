/**
 * useSugerenciasProveedor.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que conviene comprarle al proveedor elegido (agotado o
 *            por acabarse, con la cantidad según lo vendido) y la acción
 *            de agregarlo a la compra o al pedido con esa cantidad.
 *
 * POR QUÉ EXISTE: El dueño quiere ver la recomendación DENTRO de Nueva
 *            compra y Nuevo pedido, no en una pantalla aparte (ronda 18).
 *            Reusa la recomendación que ya existe; si falla o tarda, la
 *            compra sigue igual: las sugerencias son solo una ayuda.
 *
 * DEPENDE DE: hooks/useRecomendacionCompras.ts (useItemsRecomendados), hooks/useSugeridosAlLlegar.ts
 * USADO EN:   app/(erp)/compras/directa/page.tsx, app/(erp)/compras/pedidos/nuevo/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useMemo } from 'react';
import type { ProductoRecomendado, UrgenciaRecomendacion } from '@/lib/recomendacionCompras';
import type { Proveedor } from '@/types/compras';
import type { DatosInventario } from '@/types/inventario';
import type { LineasRecepcion } from './useRecepcion';
import { useItemsRecomendados } from './useRecomendacionCompras';
import { lineasSugeridas } from './useSugeridosAlLlegar';

const PESO_URGENCIA: Record<UrgenciaRecomendacion, number> = { agotado: 0, pocos_dias: 1, bajo_minimo: 2 };

export interface SugerenciasProveedor {
  /** Del proveedor elegido y que todavía no están en la lista, lo más urgente primero. */
  items: ProductoRecomendado[];
  /** Las mismas, también las que ya están en el ticket. */
  todas: ProductoRecomendado[];
  isLoading: boolean;
  /** Con error el bloque simplemente no se pinta: no frena la compra. */
  error: string | null;
  agregar: (items: readonly ProductoRecomendado[]) => void;
}

export function useSugerenciasProveedor(
  companyId: string, proveedorId: string, datos: DatosInventario, proveedores: Proveedor[], l: LineasRecepcion,
): SugerenciasProveedor {
  // Con el inventario y los proveedores que la pantalla ya tiene: no se vuelven a pedir.
  const reco = useItemsRecomendados(companyId, datos, proveedores);
  const puestos = useMemo(() => new Set(l.lineas.map((x) => x.productoId)), [l.lineas]);
  const todas = useMemo(() => (proveedorId ? reco.items.filter((it) => it.ultimoProveedorId === proveedorId)
    .sort((a, b) => PESO_URGENCIA[a.urgencia] - PESO_URGENCIA[b.urgencia]) : []), [reco.items, proveedorId]);
  const items = useMemo(() => todas.filter((it) => !puestos.has(it.productoId)), [todas, puestos]);
  const agregar = useCallback((elegidos: readonly ProductoRecomendado[]) => {
    const nuevos = elegidos.filter((it) => !puestos.has(it.productoId)).map((it) => ({ id: it.productoId, cantidad: it.cantidadSugerida }));
    if (nuevos.length > 0) l.cargar([...l.lineas, ...lineasSugeridas(datos, nuevos, l.papel)]);
  }, [datos, l, puestos]);
  return { items, todas, isLoading: reco.isLoading, error: reco.error, agregar };
}
