/**
 * usePorPagar.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: «A quién le debo»: la lista de proveedores con deuda y los
 *            totales de la cabecera: { data, isLoading, error, recargar,
 *            totales }.
 *
 * POR QUÉ EXISTE: Une services/erp/porPagarService.ts con /compras/por-pagar.
 *            La base ya manda primero a los que tienen deuda vencida; aquí
 *            solo se suman los totales (en centavos, sin errores de coma).
 *
 * DEPENDE DE: hooks/useAsyncData.ts, lib/porPagar.ts,
 *             services/erp/porPagarService.ts
 * USADO EN:   app/(erp)/compras/por-pagar/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { SIN_PERMISO_POR_PAGAR, totalesPorPagar } from '@/lib/porPagar';
import { listarDeudas } from '@/services/erp/porPagarService';
import type { DeudaProveedor } from '@/types/porPagar';
import { useAsyncData } from './useAsyncData';

const VACIO: DeudaProveedor[] = [];

export function usePorPagar(companyId: string) {
  const carga = useAsyncData(() => listarDeudas(companyId), VACIO, companyId);
  return { ...carga, totales: totalesPorPagar(carga.data), sinPermiso: carga.error === SIN_PERMISO_POR_PAGAR };
}
