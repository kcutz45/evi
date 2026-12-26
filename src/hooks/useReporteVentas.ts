/**
 * useReporteVentas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Período elegido (un día o un mes), moverse al anterior o al
 *            siguiente, y el reporte de ventas de ese período.
 *
 * POR QUÉ EXISTE: La pestaña Ventas de Reportes solo pinta; aquí vive el
 *            estado y la carga (EVI_SPEC §2.1).
 *
 * DEPENDE DE: lib/reporteVentas.ts, lib/dates.ts, services/erp/reporteService.ts
 * USADO EN:   components/erp/reportes/ventas/ReporteVentas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { hoyGT } from '@/lib/dates';
import {
  esPeriodoActual, moverPeriodo, periodoDeHoy, rangoDe, type ModoPeriodo, type Periodo, type ReporteVentas,
} from '@/lib/reporteVentas';
import { cargarReporteVentas } from '@/services/erp/reporteService';
import { useAsyncData } from './useAsyncData';

export function useReporteVentas(companyId: string | null, inicial?: Periodo | null) {
  const hoy = hoyGT();
  const [periodo, setPeriodo] = useState<Periodo>(() => inicial ?? periodoDeHoy('dia', hoy));
  const { desde, hasta } = rangoDe(periodo);
  const carga = useAsyncData<ReporteVentas | null>(
    () => (companyId ? cargarReporteVentas(companyId, desde, hasta) : Promise.resolve(null)),
    null,
    `${companyId ?? ''}|${desde}|${hasta}`,
  );
  const esActual = esPeriodoActual(periodo, hoy);
  return {
    ...carga, periodo, hoy, esActual,
    cambiarModo: (modo: ModoPeriodo) => setPeriodo(periodoDeHoy(modo, hoy)),
    anterior: () => setPeriodo((p) => moverPeriodo(p, -1)),
    siguiente: () => setPeriodo((p) => (esPeriodoActual(p, hoy) ? p : moverPeriodo(p, 1))),
  };
}
