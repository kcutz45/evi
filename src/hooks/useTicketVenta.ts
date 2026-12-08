/**
 * useTicketVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Carga el detalle de una venta del turno para previsualizar
 *            e imprimir su comprobante térmico de 80 mm desde /caja.
 *
 * POR QUÉ EXISTE: Separa la carga asíncrona de HojaTicketVenta
 *            (arquitectura EVI_SPEC §2.1: services → hooks → components).
 *
 * DEPENDE DE: hooks/useAsyncData.ts, services/erp/ticketService.ts,
 *             lib/ticketImpresion.ts
 * USADO EN:   components/erp/caja/turno/HojaTicketVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useAsyncData } from '@/hooks/useAsyncData';
import type { DatosTicket80mm, EmpresaTicket } from '@/lib/ticketImpresion';
import { cargarTicketVenta } from '@/services/erp/ticketService';

export function useTicketVenta(companyId: string, ventaId: string, empresa: EmpresaTicket) {
  const { data, isLoading, error, recargar } = useAsyncData<DatosTicket80mm | null>(
    () => cargarTicketVenta(companyId, ventaId, empresa),
    null,
    `${companyId}:${ventaId}`,
  );
  return { ticket: data, isLoading, error, recargar };
}
