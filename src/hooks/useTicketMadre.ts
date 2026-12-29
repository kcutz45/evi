/**
 * useTicketMadre.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El ticket del punto de venta en el estado de React: piezas
 *            por sabor y bodega, los combos, sus líneas, el total y si se
 *            puede cobrar.
 *
 * POR QUÉ EXISTE: Las cuentas viven en lib/ticketMadre.ts,
 *            lib/lineasMadre.ts, lib/ticketCombo.ts y lib/cobroTicket.ts
 *            (puras). Aquí se guardan y cada operación devuelve su
 *            resultado al momento, leyendo el ticket desde un ref y no
 *            desde un estado viejo.
 *
 * DEPENDE DE: lib/ticketMadre.ts, lib/lineasMadre.ts, lib/ticketCombo.ts, lib/cobroTicket.ts
 * USADO EN:   hooks/useVender.ts, hooks/useVentanaProducto.ts, hooks/useCombosVenta.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { puedeCobrarTicket, totalDe } from '@/lib/cobroTicket';
import { conCantidad, conPrecios } from '@/lib/cantidadTicket';
import type { Combo } from '@/lib/comboSchemas';
import { madresDelTicket, lineasDe } from '@/lib/lineasMadre';
import { conPrecioAMano, sinPreciosSobrantes, type PrecioAMano } from '@/lib/precioManual';
import type { ProductoMadre, Ubicacion } from '@/lib/madreSchemas';
import { agregarCombo as agregarComboPuro, lineasDeCombos, quitarCombo, type ComboAgregado, type PedidoCombo } from '@/lib/ticketCombo';
import {
  TICKET_VACIO, agregarLista as agregarListaPura, cambiarPieza, cambiarPiezas, conProducto, conUbicaciones, quitarPieza,
  quitarPiezas as quitarPiezasPuras, sumarUno as sumarUnoPuro, type Agregado, type Pedido, type Ticket, type Trato,
} from '@/lib/ticketMadre';

// Lo que el cajero ve: «2 × Media Docena + 1 × Bolsa» son 3, no las 7 piezas sueltas; un combo cuenta 1.
function contarArticulos(grupos: { lineas: { cantidad: number }[] }[], ticket: Ticket): number {
  return grupos.reduce((a, g) => a + g.lineas.reduce((x, l) => x + l.cantidad, 0), 0)
    + ticket.combos.reduce((a, c) => a + c.veces, 0);
}

function armarGrupos(ticket: Ticket) {
  return madresDelTicket(ticket).flatMap((id) => {
    const producto = ticket.productos[id];
    return producto ? [{ producto, lineas: lineasDe(ticket, id) }] : [];
  });
}

export function useTicketMadre() {
  const [ticket, setTicket] = useState<Ticket>(TICKET_VACIO);
  const actual = useRef(ticket);
  const poner = useCallback((t: Ticket) => { const limpio = sinPreciosSobrantes(t); actual.current = limpio; setTicket(limpio); }, []);
  const agregarLista = useCallback((p: ProductoMadre, pedidos: Pedido[], codigo: string | null): Agregado => {
    const r = agregarListaPura(actual.current, p, pedidos, codigo ? 'lector' : 'busqueda', codigo);
    poner(r.ticket);
    return r;
  }, [poner]);
  const agregarCombo = useCallback((c: Combo, productos: ProductoMadre[], pedidos: PedidoCombo[], veces: number): ComboAgregado => {
    const r = agregarComboPuro(actual.current, c, productos, pedidos, veces);
    poner(r.ticket);
    return r;
  }, [poner]);
  const aplicar = useCallback((t: Ticket | null): boolean => { if (t) poner(t); return t !== null; }, [poner]);
  const cambiar = useCallback((id: number, presId: string) => aplicar(cambiarPieza(actual.current, id, presId)), [aplicar]);
  const cambiarTodas = useCallback((ids: number[], presId: string) => aplicar(cambiarPiezas(actual.current, ids, presId)), [aplicar]);
  const sumarUno = useCallback((pId: string, vId: string, presId: string, trato: Trato | null = null) => {
    const r = sumarUnoPuro(actual.current, pId, vId, presId, trato);
    if (r.pieza) poner(r.ticket);
    return r.pieza !== null;
  }, [poner]);
  const ponerCantidad = useCallback((ids: number[], pId: string, pedido: Pedido) => aplicar(conCantidad(actual.current, ids, pId, pedido)), [aplicar]);
  const ponerPrecios = useCallback((ps: ProductoMadre[]) => aplicar(conPrecios(actual.current, ps)), [aplicar]);
  const ponerPrecio = useCallback((pId: string, claves: string[], precio: PrecioAMano | null) => poner(conPrecioAMano(actual.current, pId, claves, precio)), [poner]);
  const quitar = useCallback((piezaId: number) => poner(quitarPieza(actual.current, piezaId)), [poner]);
  const quitarPiezas = useCallback((ids: number[]) => poner(quitarPiezasPuras(actual.current, ids)), [poner]);
  const quitarUnCombo = useCallback((no: number) => poner(quitarCombo(actual.current, no)), [poner]);
  const vaciar = useCallback(() => poner({ ...TICKET_VACIO, ubicaciones: actual.current.ubicaciones }), [poner]);
  const ubicar = useCallback((ubicaciones: Ubicacion[]) => poner(conUbicaciones(actual.current, ubicaciones)), [poner]);
  const recordar = useCallback((p: ProductoMadre, ubicaciones: Ubicacion[]) => poner(conUbicaciones(conProducto(actual.current, p), ubicaciones)), [poner]);
  const grupos = useMemo(() => armarGrupos(ticket), [ticket]);
  const combos = useMemo(() => lineasDeCombos(ticket), [ticket]);
  return {
    ticket, grupos, combos, articulos: contarArticulos(grupos, ticket), total: totalDe(ticket),
    puedeCobrar: puedeCobrarTicket(ticket), piezas: ticket.piezas.length, agregarLista, agregarCombo,
    cambiar, cambiarTodas, quitar, quitarPiezas, sumarUno, ponerCantidad, ponerPrecio, ponerPrecios, quitarCombo: quitarUnCombo, vaciar, recordar, ubicar,
  };
}

export type TicketMadreHook = ReturnType<typeof useTicketMadre>;
