/**
 * fiadoVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras de la venta al fiado en Vender: armar la venta
 *            (con lo que da ahora en efectivo), cuánto queda debiendo y
 *            leer qué autorización pide la base o si la que había ya no
 *            sirve.
 *
 * POR QUÉ EXISTE: La autorización vale solo para ESA venta y ESE
 *            contenido (09_motor.sql, assert_approved): el monto y el
 *            contenido que se piden tienen que ser idénticos a los que se
 *            confirman después.
 *
 * DEPENDE DE: lib/cobroTicket.ts, lib/constants.ts, lib/erpErrores.ts
 * USADO EN:   hooks/useCobroVenta.ts, components/erp/vender/HojaFiado.tsx
 * ---------------------------------------------------------------
 */
import { armarVenta } from './cobroTicket';
import { CENTAVOS } from './constants';
import { codigoErp, detalleErp } from './erpErrores';
import type { Ticket } from './ticketMadre';
import type { PagoVentaPayload, VentaPayload } from '@/types/ventas';

export interface DatosFiado {
  turnoId: string;
  ticket: Ticket;
  // Lo que da ahora en efectivo (0 = todo fiado).
  inicial: number;
  clienteId: string;
  listaPrecioId: string | null;
}

export const quedaDebiendo = (total: number, inicial: number): number =>
  Math.round((total - inicial) * CENTAVOS) / CENTAVOS;

export function armarVentaFiada(d: DatosFiado): { venta: VentaPayload; debe: number } {
  const pagos: PagoVentaPayload[] = d.inicial > 0 ? [{ method: 'efectivo', amount: d.inicial }] : [];
  const venta: VentaPayload = { ...armarVenta(d.turnoId, d.ticket, pagos, d.clienteId, d.listaPrecioId), is_credit: true };
  return { venta, debe: quedaDebiendo(venta.expected_total, d.inicial) };
}

// «REQUIERE_AUTORIZACION: credito» → 'credito'. El error llega envuelto (services: cause).
export function autorizacionPedida(err: unknown): string | null {
  const causa = err instanceof Error ? err.cause : err;
  return codigoErp(causa) === 'REQUIERE_AUTORIZACION' ? detalleErp(causa) : null;
}

const YA_NO_SIRVE = ['AUTORIZACION_INVALIDA', 'AUTORIZACION_NO_COINCIDE', 'AUTORIZACION_INSUFICIENTE'];

// La autorización guardada ya no sirve (rechazada, vencida o de otro contenido): hay que pedir otra.
export function autorizacionCaida(err: unknown): boolean {
  const causa = err instanceof Error ? err.cause : err;
  const codigo = codigoErp(causa);
  if (codigo === 'AUTORIZACION_NO_APROBADA') return detalleErp(causa) !== 'pendiente';
  return codigo !== null && YA_NO_SIRVE.includes(codigo);
}
