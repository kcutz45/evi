/**
 * useKardex.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El Kardex de un producto: qué hay hoy, sus lotes y sus
 *            últimos movimientos con el saldo después de cada uno.
 *
 * POR QUÉ EXISTE: Para saber por qué hay lo que hay: qué entró, qué se
 *            vendió, qué se botó y quién lo movió. Une el inventario
 *            (saldo de hoy) con stock_moves y deja { data, isLoading,
 *            error } a la pantalla.
 *
 * DEPENDE DE: services/erp/inventarioService.ts, services/erp/kardexService.ts,
 *             lib/kardex.ts
 * USADO EN:   app/(erp)/inventario/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { armarKardex } from '@/lib/kardex';
import { cargarInventario } from '@/services/erp/inventarioService';
import { listarKardex } from '@/services/erp/kardexService';
import type { DatosKardex } from '@/types/kardex';
import { useAsyncData } from './useAsyncData';

const VACIO: DatosKardex = { producto: null, existencia: null, ubicaciones: [], lotes: [], filas: [] };

async function cargarKardex(companyId: string, productoId: string): Promise<DatosKardex> {
  const inv = await cargarInventario(companyId);
  const producto = inv.productos.find((p) => p.id === productoId) ?? null;
  if (!producto) return { ...VACIO, ubicaciones: inv.ubicaciones };
  const existencia = inv.existencias.find((e) => e.producto.id === productoId) ?? null;
  const ids = new Set([producto.variantId, ...producto.sabores.map((s) => s.id)]);
  const movimientos = await listarKardex(companyId, [...ids]);
  return {
    producto, existencia, ubicaciones: inv.ubicaciones,
    lotes: inv.lotes.filter((l) => ids.has(l.variantId)),
    filas: armarKardex(movimientos, new Set(inv.ubicaciones.map((u) => u.id)), existencia?.total ?? 0),
  };
}

export function useKardex(companyId: string | null, productoId: string) {
  return useAsyncData<DatosKardex>(
    () => (companyId ? cargarKardex(companyId, productoId) : Promise.resolve(VACIO)),
    VACIO,
    `${companyId ?? ''}:${productoId}`,
  );
}
