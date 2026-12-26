/**
 * useCuentaProveedor.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El estado de cuenta de un proveedor (facturas con saldo y
 *            pagos) y anular un pago: { data, isLoading, error, recargar,
 *            debe, anulando, anular }.
 *
 * POR QUÉ EXISTE: Une services/erp/porPagarService.ts con la cuenta del
 *            proveedor. Anular lo puede solo el Dueño y la base lo exige;
 *            aquí solo se pide el motivo y se recarga.
 *
 * DEPENDE DE: hooks/useAsyncData.ts, lib/porPagar.ts,
 *             services/erp/porPagarService.ts
 * USADO EN:   app/(erp)/compras/proveedores/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { MOTIVO_MINIMO_ANULAR_PAGO } from '@/lib/constants';
import { SIN_PERMISO_POR_PAGAR, totalPendiente } from '@/lib/porPagar';
import { anularPagoProveedor, estadoCuentaProveedor } from '@/services/erp/porPagarService';
import type { EstadoCuentaProveedor } from '@/types/porPagar';
import { useAsyncData } from './useAsyncData';

// puede: sin el permiso de pagar no se consulta (la base lo negaría).
export function useCuentaProveedor(companyId: string, proveedorId: string, puede: boolean) {
  const carga = useAsyncData<EstadoCuentaProveedor | null>(
    () => (puede ? estadoCuentaProveedor(companyId, proveedorId) : Promise.resolve(null)), null, `${companyId}|${proveedorId}|${puede}`);
  const [anulando, setAnulando] = useState(false);

  // Devuelve el error para mostrarlo en la hoja, o null si salió bien.
  const anular = async (pagoId: string, motivo: string): Promise<string | null> => {
    const m = motivo.trim();
    if (m.length < MOTIVO_MINIMO_ANULAR_PAGO) return `Explique por qué se anula (al menos ${MOTIVO_MINIMO_ANULAR_PAGO} letras).`;
    setAnulando(true);
    try {
      await anularPagoProveedor(companyId, pagoId, m);
      carga.recargar();
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'No fue posible anular el pago.';
    } finally {
      setAnulando(false);
    }
  };

  return { ...carga, sinPermiso: carga.error === SIN_PERMISO_POR_PAGAR, debe: totalPendiente(carga.data?.pendientes ?? []), anulando, anular };
}
