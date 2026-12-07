/**
 * useCobroVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Confirmar la venta con uno o varios pagos (efectivo,
 *            tarjeta, transferencia, mixto) y cliente opcional,
 *            devolviendo el número V-….
 *
 * POR QUÉ EXISTE: La clave del intento hace que un doble toque en
 *            «Cobrar» no guarde dos ventas: la base devuelve la misma.
 *            Si algo falla, el ticket no se toca.
 *
 * DEPENDE DE: hooks/useEnvio.ts, services/erp/ventaService.ts, lib/cobroTicket.ts
 * USADO EN:   hooks/useVender.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef } from 'react';
import { useEnvio } from '@/hooks/useEnvio';
import { armarVenta } from '@/lib/cobroTicket';
import type { Ticket } from '@/lib/ticketMadre';
import { confirmarVenta, numeroDeVenta } from '@/services/erp/ventaService';
import type { PagoVentaPayload } from '@/types/ventas';
import { nuevoUuid } from '@/lib/uuid';

export interface VentaHecha {
  id: string;
  numero: string | null;
  total: number;
  pagos: PagoVentaPayload[];
}

// ticketVacio: al vaciar el ticket empieza otro intento. Si no, un ticket nuevo igual al de una
// venta cuya respuesta se perdió reusaría su clave y la base devolvería la venta vieja.
export function useCobroVenta(companyId: string, ticketVacio: boolean) {
  const envio = useEnvio();
  const intento = useRef({ firma: '', clave: '' });
  useEffect(() => { if (ticketVacio) intento.current = { firma: '', clave: '' }; }, [ticketVacio]);
  const claveDe = (firma: string) => {
    if (intento.current.firma !== firma) intento.current = { firma, clave: nuevoUuid() };
    return intento.current.clave;
  };
  const cobrar = async (
    turnoId: string,
    ticket: Ticket,
    pagos: PagoVentaPayload[],
    clienteId?: string | null,
    listaPrecioId?: string | null,
  ): Promise<VentaHecha | null> => {
    const venta = armarVenta(turnoId, ticket, pagos, clienteId, listaPrecioId);
    // La clave no depende de los pagos: si la red falló pero la venta sí se guardó, cambiar de
    // efectivo a tarjeta y reintentar no crea otra venta (la base responde CLAVE_REUTILIZADA).
    const clave = claveDe(JSON.stringify({ ...venta, payments: undefined }));
    let hecha: VentaHecha | null = null;
    const ok = await envio.enviar(async () => {
      const id = await confirmarVenta(companyId, clave, venta);
      hecha = { id, numero: await numeroDeVenta(companyId, id), total: venta.expected_total, pagos: venta.payments };
    });
    if (ok) intento.current = { firma: '', clave: '' };
    return ok ? hecha : null;
  };
  return { cobrar, cobrando: envio.enviando, error: envio.error, cerrarError: envio.cerrarError };
}
