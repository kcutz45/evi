/**
 * useHistorialTurnos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Carga la lista de arqueos aprobados (`status = 'cuadrada'`)
 *            y el detalle completo de un turno cerrado (conteos,
 *            movimientos de efectivo y ventas).
 *
 * POR QUÉ EXISTE: Separa la orquestación de datos de PanelArqueosCaja y
 *            HojaDetalleTurno (EVI_SPEC §2.1).
 *
 * DEPENDE DE: hooks/useAsyncData.ts, services/erp/historialCajaService.ts
 * USADO EN:   components/erp/caja/turno/PanelArqueosCaja.tsx,
 *             components/erp/caja/turno/HojaDetalleTurno.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useAsyncData } from '@/hooks/useAsyncData';
import { LIMITE_HISTORIAL_TURNOS } from '@/lib/constants';
import { cargarDetalleTurno, listarTurnosAprobados } from '@/services/erp/historialCajaService';
import type { DetalleTurnoHistorial, TurnoAprobado } from '@/types/historialCaja';

const VACIO: TurnoAprobado[] = [];

// cortado: llegaron tantos como el tope; puede haber turnos más viejos que no se ven.
export function useHistorialTurnos(companyId: string, version: number) {
  const carga = useAsyncData<TurnoAprobado[]>(
    () => listarTurnosAprobados(companyId),
    VACIO,
    `${companyId}:turnos:${version}`,
  );
  return { ...carga, cortado: carga.data.length >= LIMITE_HISTORIAL_TURNOS, limite: LIMITE_HISTORIAL_TURNOS };
}

export function useDetalleTurno(companyId: string, turno: TurnoAprobado) {
  return useAsyncData<DetalleTurnoHistorial | null>(
    () => cargarDetalleTurno(companyId, turno),
    null,
    `${companyId}:detalle-turno:${turno.id}`,
  );
}
