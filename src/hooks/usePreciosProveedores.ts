/**
 * usePreciosProveedores.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: producto → último costo por unidad que cobró cada proveedor, del más bajo al más alto.
 *
 * POR QUÉ EXISTE: Al comprar se necesita recordar a cuánto se pagó y comparar, sin ir a otro módulo.
 *
 * DEPENDE DE: services/erp/costoPapelService.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/compras/directa/page.tsx, components/erp/compras/comprar/PreciosAnteriores.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useMemo } from 'react';
import { cargarCostosPorProveedor, type UltimaCompra } from '@/services/erp/costoPapelService';
import type { Producto } from '@/types/catalogo';
import { useAsyncData } from './useAsyncData';

const VACIO = new Map<string, UltimaCompra[]>();
export type PreciosProveedores = Map<string, UltimaCompra[]>;

// Si falla no se muestran: comparar ayuda, pero no debe frenar la compra.
export function usePreciosProveedores(companyId: string, productos: Producto[]): PreciosProveedores {
  const { data } = useAsyncData(() => cargarCostosPorProveedor(companyId).catch(() => VACIO), VACIO, companyId);
  return useMemo(() => new Map(productos.map((p) => {
    // Con varios sabores queda la compra más reciente de cada proveedor.
    const porProveedor = new Map<string, UltimaCompra>();
    for (const c of [p.variantId, ...p.sabores.map((s) => s.id)].flatMap((v) => data.get(v) ?? [])) {
      const clave = c.proveedorId ?? '';
      const antes = porProveedor.get(clave);
      if (!antes || c.fecha > antes.fecha) porProveedor.set(clave, c);
    }
    return [p.id, [...porProveedor.values()].sort((a, b) => a.costo - b.costo)];
  })), [data, productos]);
}
