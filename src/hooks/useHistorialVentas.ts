/**
 * useHistorialVentas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Carga el registro histórico de ventas de la empresa
 *            activa para la pestaña «Registro de ventas» en /caja.
 *
 * POR QUÉ EXISTE: Mantiene los componentes sin acceso directo a Supabase
 *            y permite refrescar automáticamente tras anular una venta.
 *
 * DEPENDE DE: hooks/useAsyncData.ts, services/erp/historialCajaService.ts
 * USADO EN:   components/erp/caja/turno/PanelVentasCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useAsyncData } from '@/hooks/useAsyncData';
import { LIMITE_HISTORIAL_VENTAS } from '@/lib/constants';
import { listarVentasHistorial } from '@/services/erp/historialCajaService';
import type { VentaHistorial } from '@/types/historialCaja';

const VACIO: VentaHistorial[] = [];

// cortado: llegaron tantas como el tope, así que puede haber más viejas que no se ven. Con
// «Mes» o «Todas» los totales serían parciales: la pantalla debe avisar «las últimas 150».
export function useHistorialVentas(companyId: string, version: number) {
  const carga = useAsyncData<VentaHistorial[]>(
    () => listarVentasHistorial(companyId),
    VACIO,
    `${companyId}:ventas:${version}`,
  );
  return { ...carga, cortado: carga.data.length >= LIMITE_HISTORIAL_VENTAS, limite: LIMITE_HISTORIAL_VENTAS };
}
