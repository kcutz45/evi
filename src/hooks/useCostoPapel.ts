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
import { cargarUltimasCompras, type UltimaCompra } from '@/services/erp/costoPapelService';
import type { Producto } from '@/types/catalogo';
import { useAsyncData } from './useAsyncData';

const VACIO = new Map<string, UltimaCompra>();

// producto → su última compra (la de su variante principal o la de un sabor). Si falla, sin datos: se sugiere el promedio.
export function useUltimasCompras(companyId: string, productos: Producto[]): Map<string, UltimaCompra> {
  const { data } = useAsyncData(() => cargarUltimasCompras(companyId).catch(() => VACIO), VACIO, companyId);
  // Memo: los efectos que lo usan no deben correr en cada pintada.
  return useMemo(() => {
    const porProducto = new Map<string, UltimaCompra>();
    for (const p of productos) {
      const ultima = [p.variantId, ...p.sabores.map((s) => s.id)].map((v) => data.get(v)).find((c) => c !== undefined);
      if (ultima) porProducto.set(p.id, ultima);
    }
    return porProducto;
  }, [data, productos]);
}

// producto → costo por unidad base como venía en el comprobante de su última compra.
export function useCostoPapel(companyId: string, productos: Producto[]): Map<string, number> {
  const ultimas = useUltimasCompras(companyId, productos);
  return useMemo(() => new Map([...ultimas].map(([id, u]) => [id, u.costo])), [ultimas]);
}
