/**
 * useVentasProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo vendido de un producto en el período elegido (hoy, 7
 *            días, mes, año o las fechas que se elijan): total, costo y
 *            ganancia, y cuánto de eso ya se cobró.
 *
 * POR QUÉ EXISTE: El panel de la ficha muestra la ganancia generada
 *            según el período (pedido del cliente, 17-dic-2026).
 *
 * DEPENDE DE: services/erp/reporteService.ts, lib/fichaResumen.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/productos/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { hoyGT } from '@/lib/dates';
import { rangoFicha, type PeriodoFicha, type Rango } from '@/lib/fichaResumen';
import { cargarVentasProducto, type VentasProducto } from '@/services/erp/reporteService';
import { useAsyncData } from './useAsyncData';

export function useVentasProducto(companyId: string, variantes: string[]) {
  const [periodo, setPeriodo] = useState<PeriodoFicha>('mes');
  const [propio, setPropio] = useState<Rango>(() => ({ desde: `${hoyGT().slice(0, 7)}-01`, hasta: hoyGT() }));
  const { desde, hasta } = rangoFicha(periodo, propio);
  const clave = variantes.join(',');
  const carga = useAsyncData<VentasProducto | null>(
    () => (variantes.length > 0 ? cargarVentasProducto(companyId, variantes, desde, hasta) : Promise.resolve(null)),
    null,
    `${companyId}|${clave}|${desde}|${hasta}`,
  );
  return { ...carga, periodo, cambiarPeriodo: setPeriodo, propio, cambiarPropio: setPropio };
}
