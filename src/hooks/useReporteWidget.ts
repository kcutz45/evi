/**
 * useReporteWidget.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El reporte de los últimos 30 días para los widgets de reportes.
 *
 * POR QUÉ EXISTE: Cada widget lo pide por su cuenta, pero viaja una sola vez
 *            (lib/unaVez.ts) y solo si hay alguno puesto en el Dashboard.
 *
 * DEPENDE DE: services/erp/reporteNegocioService.ts, hooks/useAsyncData.ts
 * USADO EN:   components/erp/panel/widgets/WidgetReporte.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { hoyGT } from '@/lib/dates';
import { RANGO_INICIAL, rangoHasta, type ReporteNegocio } from '@/lib/reporteNegocio';
import { unaVez } from '@/lib/unaVez';
import { cargarReporteNegocio } from '@/services/erp/reporteNegocioService';
import { useAsyncData } from './useAsyncData';

export function useReporteWidget(companyId: string) {
  const { desde, hasta } = rangoHasta(hoyGT(), RANGO_INICIAL);
  const clave = `reporte|${companyId}|${hasta}`;
  return useAsyncData<ReporteNegocio | null>(() => unaVez(clave, () => cargarReporteNegocio(companyId, desde, hasta)), null, clave, clave);
}
