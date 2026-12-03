/**
 * useReporteContador.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El reporte del mes elegido para el contador, y cambiar de
 *            mes (anterior / siguiente, sin pasar del mes actual); y
 *            corregir el IVA de una factura que se guardó sin él.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta; aquí vive qué mes se ve y la
 *            carga con { data, isLoading, error }.
 *
 * DEPENDE DE: services/erp/reporteService.ts, services/erp/facturaService.ts,
 *             lib/dates.ts, hooks/useAsyncData.ts, hooks/useEnvio.ts
 * USADO EN:   app/(erp)/reportes-erp/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { inicioDeMesGT, moverMes } from '@/lib/dates';
import type { ReporteMes } from '@/lib/reporteContador';
import { corregirIvaCompra } from '@/services/erp/facturaService';
import { cargarReporteMes } from '@/services/erp/reporteService';
import { useAsyncData } from './useAsyncData';
import { useEnvio } from './useEnvio';

export function useReporteContador(companyId: string | null) {
  const actual = inicioDeMesGT();
  const [mes, setMes] = useState(actual);
  const carga = useAsyncData<ReporteMes | null>(
    () => (companyId ? cargarReporteMes(companyId, mes) : Promise.resolve(null)), null, `${companyId ?? ''}|${mes}`,
  );
  const esActual = mes >= actual;
  const envio = useEnvio();
  // true = quedó; el reporte se vuelve a pedir con el IVA nuevo.
  const corregirIva = async (facturaId: string, motivo: string) => {
    if (!companyId) return false;
    const ok = await envio.enviar(() => corregirIvaCompra(companyId, facturaId, motivo));
    if (ok) carga.recargar();
    return ok;
  };
  return {
    ...carga, mes, esActual, corregirIva, corrigiendo: envio.enviando, errorCorreccion: envio.error, cerrarErrorCorreccion: envio.cerrarError,
    anterior: () => setMes((m) => moverMes(m, -1)),
    siguiente: () => setMes((m) => (m >= actual ? m : moverMes(m, 1))),
  };
}
