/**
 * useCostosVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cargar el costo de lo que va en el ticket y decir qué renglones quedan por debajo.
 *
 * POR QUÉ EXISTE: Se avisa junto al precio y no hasta el final, cuando la base rechaza
 *            la venta (59_precio_minimo.sql).
 *
 * DEPENDE DE: services/erp/costoVentaService.ts, lib/costoVenta.ts
 * USADO EN:   hooks/useVender.ts
 * ---------------------------------------------------------------
 */
'use client';

import { bajoCosto, type Costos } from '@/lib/costoVenta';
import type { LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import { costosDeVariantes } from '@/services/erp/costoVentaService';
import { useAsyncData } from './useAsyncData';

const SIN_COSTOS: Costos = {};

export function useCostosVenta(companyId: string, grupos: { producto: ProductoMadre; lineas: LineaCobro[] }[]) {
  const ids = [...new Set(grupos.flatMap((g) => g.producto.variantes.map((v) => v.id)))].sort();
  const { data } = useAsyncData(() => costosDeVariantes(companyId, ids), SIN_COSTOS, `${companyId}|${ids.join()}`);
  const esBajo = (l: LineaCobro) => bajoCosto(l, data);
  const primero = grupos.find((g) => g.lineas.some(esBajo))?.producto.nombre ?? null;
  return { esBajo, frena: primero ? `${primero} queda por debajo del costo. Suba el precio para cobrar.` : null };
}
