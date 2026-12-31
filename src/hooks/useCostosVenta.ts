/**
 * useCostosVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Decir qué renglones del ticket quedan por debajo del costo.
 *
 * POR QUÉ EXISTE: Se avisa junto al precio y no hasta el final, cuando la base rechaza
 *            la venta (59_precio_minimo.sql). El costo no llega al navegador: la
 *            base responde sí o no (73_ver_costos.sql).
 *
 * DEPENDE DE: services/erp/costosService.ts, lib/costoVenta.ts
 * USADO EN:   hooks/useVender.ts
 * ---------------------------------------------------------------
 */
'use client';

import { aRenglonRevisado, claveCosto } from '@/lib/costoVenta';
import type { LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import { quedanBajoCosto } from '@/services/erp/costosService';
import { useAsyncData } from './useAsyncData';

const NINGUNO: string[] = [];

async function clavesBajoCosto(companyId: string, renglones: Map<string, LineaCobro>): Promise<string[]> {
  const bajos = await quedanBajoCosto(companyId, [...renglones.values()].map(aRenglonRevisado));
  return [...renglones.keys()].filter((_, i) => bajos[i]);
}

export function useCostosVenta(companyId: string, grupos: { producto: ProductoMadre; lineas: LineaCobro[] }[]) {
  const conPrecio = grupos.flatMap((g) => g.lineas).filter((l) => l.precio !== null);
  const renglones = new Map(conPrecio.map((l) => [claveCosto(l), l]));
  // Mientras llega la respuesta no se frena: la base tiene la última palabra.
  const { data } = useAsyncData(() => clavesBajoCosto(companyId, renglones), NINGUNO, `${companyId}|${[...renglones.keys()].sort().join(';')}`);
  const esBajo = (l: LineaCobro) => l.precio !== null && data.includes(claveCosto(l));
  const primero = grupos.find((g) => g.lineas.some(esBajo))?.producto.nombre ?? null;
  return { esBajo, frena: primero ? `${primero} queda por debajo del costo. Suba el precio para cobrar.` : null };
}
