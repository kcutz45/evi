/**
 * usePanelHoy.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Carga el resumen de «Hoy» de la empresa activa y lo expone
 *            como { data, isLoading, error, recargar }.
 *
 * POR QUÉ EXISTE: El Panel de inicio lo muestra; el componente no habla
 *            con la base (EVI_SPEC §2.1).
 *
 * DEPENDE DE: services/erp/panelService.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/panel/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { hoyGT } from '@/lib/dates';
import type { PanelHoy } from '@/lib/panelHoy';
import { cargarPanelHoy } from '@/services/erp/panelService';
import { useAsyncData } from './useAsyncData';

export function usePanelHoy(companyId: string | null) {
  return useAsyncData<PanelHoy | null>(
    () => (companyId ? cargarPanelHoy(companyId) : Promise.resolve(null)),
    null,
    companyId ?? '',
    // Con la fecha: lo de ayer no se muestra como si fuera de hoy.
    companyId ? `panel|${companyId}|${hoyGT()}` : undefined,
  );
}
