/**
 * usePendientes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuántas autorizaciones esperan respuesta en la empresa
 *            activa: { data, isLoading, error }.
 *
 * POR QUÉ EXISTE: El panel avisa al Dueño y al Gerente que hay algo por
 *            decidir. La pantalla completa de pendientes es la fase 6.
 *
 * DEPENDE DE: services/erp/empresaService.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/panel/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { contarPendientes } from '@/services/erp/empresaService';
import { useAsyncData } from './useAsyncData';

export function usePendientes(companyId: string | null) {
  return useAsyncData<number | null>(
    () => (companyId ? contarPendientes(companyId) : Promise.resolve(null)),
    null,
    companyId ?? '',
  );
}
