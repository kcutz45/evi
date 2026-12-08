/**
 * useCobroVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Confirmar la venta con uno o varios pagos (efectivo,
 *            tarjeta, transferencia, mixto) y cliente opcional,
 *            devolviendo el número V-…. También al fiado: si pasa el
 *            límite del cliente, pide la autorización al Dueño y, cuando
 *            la aprueba, se vuelve a cobrar con ella.
 *
 * POR QUÉ EXISTE: La clave del intento hace que un doble toque en
 *            «Cobrar» no guarde dos ventas: la base devuelve la misma.
 *            Si algo falla, el ticket no se toca.
 *
 * DEPENDE DE: hooks/useEnvio.ts, services/erp/ventaService.ts,
 *             services/erp/autorizacionService.ts, lib/cobroTicket.ts, lib/fiadoVenta.ts
 * USADO EN:   hooks/useVender.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef } from 'react';
import { useEnvio } from '@/hooks/useEnvio';
import { armarVenta } from '@/lib/cobroTicket';
import { armarVentaFiada, autorizacionCaida, autorizacionPedida, type DatosFiado } from '@/lib/fiadoVenta';
import type { Ticket } from '@/lib/ticketMadre';
import { nuevoUuid } from '@/lib/uuid';
import { pedirAutorizacion } from '@/services/erp/autorizacionService';
import { confirmarVenta, numeroDeVenta } from '@/services/erp/ventaService';
import type { PagoVentaPayload, VentaPayload } from '@/types/ventas';

export interface VentaHecha {
  id: string;
  numero: string | null;
  total: number;
  pagos: PagoVentaPayload[];
}

// Al fiado: la venta quedó, o espera el sí del Dueño (con el id de la solicitud).
export type ResultadoFiado = { tipo: 'hecha'; venta: VentaHecha } | { tipo: 'espera'; autorizacionId: string };

// La clave no depende de los pagos ni de si es fiado: si la red falló pero la venta sí se
// guardó, cambiar la forma de pago y reintentar no crea otra venta (CLAVE_REUTILIZADA).
const firmaDe = ({ payments: _p, is_credit: _c, approvals: _a, ...resto }: VentaPayload) => JSON.stringify(resto);

async function guardarVenta(companyId: string, clave: string, venta: VentaPayload): Promise<VentaHecha> {
  const id = await confirmarVenta(companyId, clave, venta);
  return { id, numero: await numeroDeVenta(companyId, id), total: venta.expected_total, pagos: venta.payments };
}

type Enviar = (guardar: (clave: string) => Promise<unknown>) => Promise<boolean>;

// Al fiado: comparte la clave del cobro (cambiar de forma de pago no crea otra venta).
function useFiado(companyId: string, ticketVacio: boolean, enviar: Enviar, claveDe: (firma: string) => string,
  olvidarIntento: () => void) {
  // La autorización pedida vale para ESTA venta (su clave) y este contenido; se guarda aquí
  // (no en la hoja) para que cerrar y volver a abrir la hoja no la pierda.
  const pedida = useRef<{ contenido: string; id: string } | null>(null);
  useEffect(() => { if (ticketVacio) pedida.current = null; }, [ticketVacio]);
  const fiar = async (d: DatosFiado): Promise<ResultadoFiado | null> => {
    const { venta: base, debe } = armarVentaFiada(d);
    const contenido = JSON.stringify(base);
    const id = pedida.current?.contenido === contenido ? pedida.current.id : null;
    const venta = id ? { ...base, approvals: { credito: id } } : base;
    const clave = claveDe(firmaDe(venta));
    // Se llena dentro de enviar (TS no ve esa asignación si es un let suelto).
    const salida: { r: ResultadoFiado | null } = { r: null };
    const ok = await enviar(async () => {
      try {
        salida.r = { tipo: 'hecha', venta: await guardarVenta(companyId, clave, venta) };
      } catch (err) {
        if (id && autorizacionCaida(err)) pedida.current = null;
        if (id || autorizacionPedida(err) !== 'credito') throw err;
        const autorizacionId = await pedirAutorizacion({
          companyId, tipo: 'credito', documento: 'sale', documentoId: clave, contenido: base, monto: debe, motivo: null,
        });
        pedida.current = { contenido, id: autorizacionId };
        salida.r = { tipo: 'espera', autorizacionId };
      }
    });
    if (ok && salida.r?.tipo === 'hecha') { olvidarIntento(); pedida.current = null; }
    return ok ? salida.r : null;
  };
  return { fiar, sigueEnEspera: () => pedida.current !== null };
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
  const cobrar = async (turnoId: string, ticket: Ticket, pagos: PagoVentaPayload[], clienteId?: string | null,
    listaPrecioId?: string | null): Promise<VentaHecha | null> => {
    const venta = armarVenta(turnoId, ticket, pagos, clienteId, listaPrecioId);
    const clave = claveDe(firmaDe(venta));
    let hecha: VentaHecha | null = null;
    const ok = await envio.enviar(async () => { hecha = await guardarVenta(companyId, clave, venta); });
    if (ok) intento.current = { firma: '', clave: '' };
    return ok ? hecha : null;
  };
  const { fiar, sigueEnEspera } = useFiado(companyId, ticketVacio, envio.enviar, claveDe, () => { intento.current = { firma: '', clave: '' }; });
  return { cobrar, fiar, sigueEnEspera, cobrando: envio.enviando, error: envio.error, cerrarError: envio.cerrarError };
}
