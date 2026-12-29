/**
 * usePreciosProveedores.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: producto → último costo por unidad que cobró cada proveedor, del más bajo al más alto.
 *
 * POR QUÉ EXISTE: Al comprar se necesita recordar a cuánto se pagó y comparar, sin ir a otro módulo.
 *
 * DEPENDE DE: services/erp/costoPapelService.ts, hooks/useAsyncData.ts
 * USADO EN:   components/erp/compras/comprar/{FlujoComprar,CostosLinea}.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useMemo } from 'react';
import { cargarCostosPorProveedor, type CostoProveedor } from '@/services/erp/costoPapelService';
import type { Producto } from '@/types/catalogo';
import { useAsyncData } from './useAsyncData';

const VACIO = new Map<string, CostoProveedor[]>();
export type PreciosProveedores = Map<string, CostoProveedor[]>;

// Si falla no se muestran: comparar ayuda, pero no debe frenar la compra.
export function usePreciosProveedores(companyId: string, productos: Producto[]): PreciosProveedores {
  const { data } = useAsyncData(() => cargarCostosPorProveedor(companyId).catch(() => VACIO), VACIO, companyId);
  return useMemo(() => new Map(productos.map((p) => {
    // Con varios sabores queda la compra más reciente de cada proveedor.
    const porProveedor = new Map<string, CostoProveedor>();
    for (const c of [p.variantId, ...p.sabores.map((s) => s.id)].flatMap((v) => data.get(v) ?? [])) {
      const clave = c.proveedorId ?? '';
      const antes = porProveedor.get(clave);
      const nueva = !antes || c.fecha > antes.fecha ? c : antes;
      porProveedor.set(clave, antes ? { ...nueva, unidades: antes.unidades + c.unidades, gastado: antes.gastado + c.gastado } : c);
    }
    return [p.id, [...porProveedor.values()].sort((a, b) => a.costo - b.costo)];
  })), [data, productos]);
}
