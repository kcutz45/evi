/**
 * useSugeridosAlLlegar.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Anota de una vez los productos que manda la Recomendación
 *            de compras (?productos=id:cantidad,…) cuando la persona
 *            llega al paso «Productos».
 *
 * POR QUÉ EXISTE: El pedido nuevo y la compra directa reciben la misma
 *            lista. Se espera a ese paso porque ahí ya se conoce el
 *            proveedor y ya cargó el costo del último comprobante.
 *
 * DEPENDE DE: lib/recepcion.ts, hooks/useRecepcion.ts
 * USADO EN:   hooks/usePedidoNuevo.ts, app/(erp)/compras/directa/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef } from 'react';
import { lineaRecepcion } from '@/lib/recepcion';
import type { DatosInventario } from '@/types/inventario';
import type { LineasRecepcion } from './useRecepcion';

export type Sugeridos = { id: string; cantidad: number }[];

// En la presentación más grande y con el costo de la última compra.
export function lineasSugeridas(datos: DatosInventario, sugeridos: Sugeridos, papel: Map<string, number>) {
  const existencia = new Map(datos.existencias.map((e) => [e.producto.id, e]));
  return sugeridos.flatMap(({ id, cantidad }) => {
    const p = datos.productos.find((x) => x.id === id);
    return p ? [{ ...lineaRecepcion(p, existencia.get(id), papel.get(id)), cantidad: String(cantidad) }] : [];
  });
}

export function useSugeridosAlLlegar(enProductos: boolean, sugeridos: Sugeridos, datos: DatosInventario, l: LineasRecepcion) {
  const puestos = useRef(false);
  useEffect(() => {
    if (!enProductos || puestos.current || sugeridos.length === 0 || datos.productos.length === 0) return;
    puestos.current = true;
    if (l.lineas.length === 0) l.cargar(lineasSugeridas(datos, sugeridos, l.papel));
  }, [enProductos, sugeridos, datos, l]);
}
