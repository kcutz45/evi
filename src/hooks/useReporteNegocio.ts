/**
 * useReporteNegocio.ts
 *
 * PROPÓSITO:  Los días elegidos (7, 30, 90, 365) y el reporte de negocio de ese rango.
 * POR QUÉ EXISTE: La pantalla solo pinta; aquí viven el estado y la carga.
 * DEPENDE DE: services/erp/reporteNegocioService.ts, lib/reporteNegocio.ts
 * USADO EN:   components/erp/reportes/negocio/ReporteNegocio.tsx
 */
'use client';

import { useState } from 'react';
import { hoyGT } from '@/lib/dates';
import { RANGO_INICIAL, rangoHasta, type ReporteNegocio } from '@/lib/reporteNegocio';
import { cargarReporteNegocio } from '@/services/erp/reporteNegocioService';
import { useAsyncData } from './useAsyncData';

export function useReporteNegocio(companyId: string) {
  const [dias, setDias] = useState<number>(RANGO_INICIAL);
  const { desde, hasta } = rangoHasta(hoyGT(), dias);
  const carga = useAsyncData<ReporteNegocio | null>(() => cargarReporteNegocio(companyId, desde, hasta), null, `${companyId}|${desde}|${hasta}`);
  return { ...carga, dias, setDias };
}
