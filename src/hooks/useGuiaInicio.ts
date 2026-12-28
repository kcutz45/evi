/**
 * useGuiaInicio.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los pasos de la guía de inicio con su avance real:
 *            { pasos, isLoading, error, recargar }.
 *
 * POR QUÉ EXISTE: Lo usan el aviso del Panel y la pantalla de la guía.
 *            Con companyId null no consulta (roles que no la ven).
 *
 * DEPENDE DE: services/erp/guiaService.ts, hooks/useAsyncData.ts
 * USADO EN:   components/erp/guia/AvisoGuia.tsx, app/(erp)/guia/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useMemo } from 'react';
import { pasosConAvance, type AvanceGuia } from '@/lib/pasosArranque';
import { cargarAvanceGuia } from '@/services/erp/guiaService';
import { useAsyncData } from './useAsyncData';

export function useGuiaInicio(companyId: string | null) {
  const { data, isLoading, error, recargar } = useAsyncData<AvanceGuia | null>(
    () => (companyId ? cargarAvanceGuia(companyId) : Promise.resolve(null)), null, companyId ?? '',
    companyId ? `guia|${companyId}` : undefined,
  );
  const pasos = useMemo(() => (data ? pasosConAvance(data) : null), [data]);
  return { pasos, isLoading, error, recargar };
}
