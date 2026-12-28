/**
 * useCobroVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Confirmar la venta con uno o varios pagos (efectivo,
 *            tarjeta, transferencia, mixto) y cliente opcional,
 *            devolviendo el número V-…. También al fiado: si pasa el
 *            límite del cliente, pide la autorización al Dueño y, cuando
 *            la aprueba, se vuelve a cobrar con ella. También deja la venta
 *            por recaudar o la guarda como pedido (58).
 *
 * POR QUÉ EXISTE: La clave del intento hace que un doble toque en
 *            «Cobrar» no guarde dos ventas: la base devuelve la misma.
 *            Si algo falla, el ticket no se toca.
 *
 * DEPENDE DE: hooks/useEnvio.ts, services/erp/ventaService.ts,
 *             services/erp/pedidoClienteService.ts, hooks/useCreditoConPermiso.ts,
 *             lib/cobroTicket.ts, lib/fiadoVenta.ts
 * USADO EN:   hooks/useVender.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef } from 'react';
import { useCreditoConPermiso } from '@/hooks/useCreditoConPermiso';
import { useEnvio } from '@/hooks/useEnvio';
import { armarVenta } from '@/lib/cobroTicket';
import { armarVentaFiada, type DatosFiado } from '@/lib/fiadoVenta';
import { aDinero, type PedidoValido } from '@/lib/pedidosCliente';
import type { Ticket } from '@/lib/ticketMadre';
import { nuevoUuid } from '@/lib/uuid';
import { numeroDePedido, tomarPedido } from '@/services/erp/pedidoClienteService';
import { confirmarVenta, numeroDeVenta } from '@/services/erp/ventaService';
import type { PagoVentaPayload, ResultadoFiado, VentaHecha, VentaPayload } from '@/types/ventas';

export type { ResultadoFiado, VentaHecha } from '@/types/ventas';

// De quién y con qué se arma la venta en pantalla.
export interface ContextoVenta { turnoId: string; ticket: Ticket; clienteId?: string | null; lista?: string | null }

export interface PedidoHecho extends PedidoValido { id: string; numero: string | null; total: number }

// La clave no depende de los pagos ni de cuándo se cobra: si la red falló pero la venta sí se
// guardó, cambiar la forma de pago y reintentar no crea otra venta (CLAVE_REUTILIZADA).
const firmaDe = ({ payments: _p, is_credit: _c, approvals: _a, collect_later: _l, collect_note: _n, ...resto }: VentaPayload) => JSON.stringify(resto);

async function guardarVenta(companyId: string, clave: string, venta: VentaPayload): Promise<VentaHecha> {
  const id = await confirmarVenta(companyId, clave, venta);
  return { id, numero: await numeroDeVenta(companyId, id), total: venta.expected_total, pagos: venta.payments };
}

async function guardarPedido(companyId: string, clave: string, venta: VentaPayload, clienteId: string, d: PedidoValido): Promise<PedidoHecho> {
  const id = await tomarPedido(companyId, clave, {
    customer_id: clienteId, delivery_date: d.entrega, expected_total: venta.expected_total, lines: venta.lines,
    ...(venta.price_list_id ? { price_list_id: venta.price_list_id } : {}), ...(d.nota ? { note: d.nota } : {}),
    ...(d.anticipo ? { deposit: aDinero(d.anticipo) } : {}),
  });
  return { ...d, id, numero: await numeroDePedido(companyId, id), total: venta.expected_total };
}

// Una clave por intento. ticketVacio: al vaciar el ticket empieza otro intento. Si no, un ticket nuevo igual
// al de una venta cuya respuesta se perdió reusaría su clave y la base devolvería la venta vieja.
function useClaveIntento(ticketVacio: boolean) {
  const intento = useRef({ firma: '', clave: '' });
  const olvidar = () => { intento.current = { firma: '', clave: '' }; };
  useEffect(() => { if (ticketVacio) intento.current = { firma: '', clave: '' }; }, [ticketVacio]);
  const claveDe = (venta: VentaPayload) => {
    const firma = firmaDe(venta);
    if (intento.current.firma !== firma) intento.current = { firma, clave: nuevoUuid() };
    return intento.current.clave;
  };
  return { claveDe, olvidar };
}

export function useCobroVenta(companyId: string, ticketVacio: boolean) {
  const envio = useEnvio();
  const { claveDe, olvidar } = useClaveIntento(ticketVacio);
  const { guardarConPermiso, sigueEnEspera } = useCreditoConPermiso(companyId, ticketVacio, envio.enviar);
  const guardar = async <T,>(venta: VentaPayload, paso: (clave: string) => Promise<T>): Promise<T | null> => {
    const clave = claveDe(venta);
    const salida: { r: T | null } = { r: null };
    const ok = await envio.enviar(async () => { salida.r = await paso(clave); });
    if (ok) olvidar();
    return ok ? salida.r : null;
  };
  const cobrar = (c: ContextoVenta, pagos: PagoVentaPayload[]) => {
    const venta = armarVenta(c.turnoId, c.ticket, pagos, c.clienteId, c.lista);
    return guardar(venta, (clave) => guardarVenta(companyId, clave, venta));
  };
  const porRecaudar = (c: ContextoVenta, nota: string) => {
    const venta: VentaPayload = { ...armarVenta(c.turnoId, c.ticket, [], c.clienteId, c.lista), collect_later: true, ...(nota ? { collect_note: nota } : {}) };
    return guardar(venta, (clave) => guardarVenta(companyId, clave, venta));
  };
  const pedir = (c: ContextoVenta & { clienteId: string }, d: PedidoValido) => {
    const venta = armarVenta(c.turnoId, c.ticket, [], c.clienteId, c.lista);
    return guardar(venta, (clave) => guardarPedido(companyId, clave, venta, c.clienteId, d));
  };
  // Comparte la clave del cobro: cambiar de forma de pago no crea otra venta.
  const fiar = async (d: DatosFiado): Promise<ResultadoFiado | null> => {
    const { venta, debe } = armarVentaFiada(d);
    const clave = claveDe(venta);
    const r = await guardarConPermiso(clave, venta, debe, (v) => guardarVenta(companyId, clave, v));
    if (r?.tipo === 'hecha') olvidar();
    return r;
  };
  return { cobrar, porRecaudar, pedir, fiar, sigueEnEspera, cobrando: envio.enviando, error: envio.error, cerrarError: envio.cerrarError };
}
