/**
 * usePanelHoy.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Carga el resumen de «Hoy» de la empresa activa y lo expone
 *            como { data, isLoading, error, recargar }; y guarda qué
 *            bloques del Panel ve cada persona y en qué orden.
 *
 * POR QUÉ EXISTE: El Panel de inicio lo muestra; el componente no habla
 *            con la base (EVI_SPEC §2.1).
 *
 * DEPENDE DE: services/erp/panelService.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/panel/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useState } from 'react';
import type { PreferenciaPanel } from '@/lib/panelBloques';
import type { PanelHoy } from '@/lib/panelHoy';
import { cargarPanelHoy, guardarPreferenciaPanel } from '@/services/erp/panelService';
import { useAsyncData } from './useAsyncData';

export function usePanelHoy(companyId: string | null) {
  return useAsyncData<PanelHoy | null>(
    () => (companyId ? cargarPanelHoy(companyId) : Promise.resolve(null)),
    null,
    companyId ?? '',
  );
}

// «Ajustar panel»: el cambio ya se ve en pantalla (estado del Panel); esto
// solo lo deja guardado. Si falla, se avisa y la vista no se deshace.
export function useGuardarPreferenciaPanel(companyId: string | null) {
  const [error, setError] = useState<string | null>(null);
  const guardar = useCallback(async (p: PreferenciaPanel) => {
    if (!companyId) return;
    try {
      await guardarPreferenciaPanel(companyId, p);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No fue posible guardar cómo desea ver el Dashboard.');
    }
  }, [companyId]);
  return { guardar, error };
}
