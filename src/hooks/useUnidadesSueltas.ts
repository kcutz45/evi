/**
 * useUnidadesSueltas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Agregar productos al ticket preguntando, solo cuando hace falta, cómo
 *            se cobran las unidades sueltas.
 *
 * POR QUÉ EXISTE: Se agrega desde el buscador, la pistola y la ventana de producto: la
 *            pregunta tiene que ser la misma en los tres.
 *
 * DEPENDE DE: hooks/useTicketMadre.ts, lib/unidadesSueltas.ts
 * USADO EN:   hooks/useVender.ts, hooks/useVentanaProducto.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import type { TicketMadreHook } from '@/hooks/useTicketMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import { agregarLista, type Falta, type Pedido, type Trato } from '@/lib/ticketMadre';
import { conTrato, preguntaDe, type PreguntaSueltas } from '@/lib/unidadesSueltas';

interface Pendiente { pregunta: PreguntaSueltas; pedidos: Pedido[]; codigo: string | null }

export function useUnidadesSueltas(ticket: TicketMadreHook) {
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);

  // Devuelve lo que falta de existencia; null = se agregó o quedó la pregunta en pantalla.
  const agregar = (p: ProductoMadre, pedidos: Pedido[], codigo: string | null): Falta | null => {
    const pregunta = preguntaDe(ticket.ticket, p, pedidos);
    if (!pregunta) return ticket.agregarLista(p, pedidos, codigo).falta;
    const { falta } = agregarLista(ticket.ticket, p, pedidos, 'busqueda', null);
    if (!falta) setPendiente({ pregunta, pedidos, codigo });
    return falta;
  };

  const responder = (trato: Trato) => {
    if (!pendiente) return;
    const { pregunta: { producto }, pedidos, codigo } = pendiente;
    ticket.agregarLista(producto, conTrato(producto, pedidos, trato), codigo);
    setPendiente(null);
  };

  return { pregunta: pendiente?.pregunta ?? null, agregar, responder, cancelar: () => setPendiente(null) };
}

export type UnidadesSueltasHook = ReturnType<typeof useUnidadesSueltas>;
