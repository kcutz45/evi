/**
 * useCostoPapel.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El último costo de compra de cada producto como venía en el
 *            comprobante, para sugerirlo al recibir o pedir.
 *
 * POR QUÉ EXISTE: Evita el doble IVA del sugerido (ver
 *            services/erp/costoPapelService.ts). Si falla, el sugerido
 *            usa el costo promedio sin sumarle IVA.
 *
 * DEPENDE DE: services/erp/costoPapelService.ts, hooks/useAsyncData.ts
 * USADO EN:   hooks/useRecepcion.ts, hooks/usePedidoNuevo.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useMemo } from 'react';
import { cargarCostoPapel } from '@/services/erp/costoPapelService';
import type { Producto } from '@/types/catalogo';
import { useAsyncData } from './useAsyncData';

const VACIO = new Map<string, number>();

// producto → costo por unidad base del papel (el de su variante principal o el de un sabor).
export function useCostoPapel(companyId: string, productos: Producto[]): Map<string, number> {
  const { data } = useAsyncData(() => cargarCostoPapel(companyId).catch(() => VACIO), VACIO, companyId);
  // Memo: los efectos que lo usan no deben correr en cada pintada.
  return useMemo(() => {
    const porProducto = new Map<string, number>();
    for (const p of productos) {
      const costo = [p.variantId, ...p.sabores.map((s) => s.id)].map((v) => data.get(v)).find((c) => c !== undefined);
      if (costo !== undefined) porProducto.set(p.id, costo);
    }
    return porProducto;
  }, [data, productos]);
}
