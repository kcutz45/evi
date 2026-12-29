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
import { listarCreditos, listarDeudas } from '@/services/erp/porPagarService';
import type { CreditoActivo, DeudaProveedor } from '@/types/porPagar';
import { useAsyncData } from './useAsyncData';

const VACIO: DeudaProveedor[] = [];

export function usePorPagar(companyId: string) {
  const carga = useAsyncData(() => listarDeudas(companyId), VACIO, companyId);
  return { ...carga, totales: totalesPorPagar(carga.data), sinPermiso: carga.error === SIN_PERMISO_POR_PAGAR };
}

interface DatosDeuda { deudas: DeudaProveedor[]; creditos: CreditoActivo[] }
const SIN_DEUDA: DatosDeuda = { deudas: [], creditos: [] };

// «Créditos activos»: el total por proveedor y cada compra con saldo.
export function useLoQueDebo(companyId: string) {
  const carga = useAsyncData<DatosDeuda>(async () => {
    const [deudas, creditos] = await Promise.all([listarDeudas(companyId), listarCreditos(companyId)]);
    return { deudas, creditos };
  }, SIN_DEUDA, companyId);
  return { ...carga, totales: totalesPorPagar(carga.data.deudas), sinPermiso: carga.error === SIN_PERMISO_POR_PAGAR };
}

// Cuánto se le debe a cada proveedor, para su lista; null si no puede verlo o todavía no carga.
export function useSaldosProveedores(companyId: string | null, puede: boolean): ReadonlyMap<string, number> | null {
  const activo = companyId !== null && puede;
  const carga = useAsyncData<DeudaProveedor[] | null>(() => (activo ? listarDeudas(companyId) : Promise.resolve(null)), null, `${companyId}-${puede}`);
  return activo && carga.data && !carga.error && !carga.isLoading ? new Map(carga.data.map((d) => [d.id, d.debe])) : null;
}
