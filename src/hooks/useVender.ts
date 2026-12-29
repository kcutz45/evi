/**
 * useVender.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Todo lo de la pantalla /vender junto: caja y turno, ticket
 *            por producto madre, buscador, ventana de sabores, combos,
 *            cliente por NIT (F8), cuentas de banco y cobro multi-pago.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta. Aquí se coordina el estado
 *            completo de una venta y se limpia todo al terminarla.
 *
 * DEPENDE DE: hooks/useCaja, useTicketMadre, useBuscadorVenta,
 *             useCobroVenta, useVentanaProducto, useCombosVenta,
 *             useBancosVenta, lib/entradaVenta.ts
 * USADO EN:   app/(erp)/vender/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { useBancosVenta } from '@/hooks/useBancosVenta';
import { useBuscadorVenta } from '@/hooks/useBuscadorVenta';
import { useCaja } from '@/hooks/useCaja';
import { useCobroVenta, type ContextoVenta } from '@/hooks/useCobroVenta';
import { useCostosVenta } from '@/hooks/useCostosVenta';
import type { PedidoValido } from '@/lib/pedidosCliente';
import { useClienteDeVenta } from '@/hooks/useClienteDeVenta';
import { useCombosVenta } from '@/hooks/useCombosVenta';
import { useTicketMadre } from '@/hooks/useTicketMadre';
import { useUnidadesSueltas, type UnidadesSueltasHook } from '@/hooks/useUnidadesSueltas';
import { useVentanaProducto } from '@/hooks/useVentanaProducto';
import { esProductoSimple, extraerCantidad, queHacerConEnter, saborQueCoincide } from '@/lib/entradaVenta';
import type { ProductoMadre, Ubicacion } from '@/lib/madreSchemas';
import type { ClienteVenta, PagoVentaPayload } from '@/types/ventas';

function abrirConTexto(p: ProductoMadre, texto: string, presentacionId: string | null, cantidad: number) {
  const varianteId = saborQueCoincide(p, extraerCantidad(texto).consulta);
  return { producto: p, varianteId, presentacionId, codigo: null, cantidadInicial: cantidad > 1 ? cantidad : undefined };
}

function sumarPiezas(ticket: ReturnType<typeof useTicketMadre>, sueltas: UnidadesSueltasHook, setAviso: (a: string | null) => void,
  p: ProductoMadre, vId: string, pId: string, cantidad: number, cod: string | null, ubs: Ubicacion[]) {
  ticket.recordar(p, ubs);
  const falta = sueltas.agregar(p, [{ varianteId: vId, presentacionId: pId, cantidad }], cod);
  if (falta) setAviso(`${falta.variante}: pidió ${falta.lleva} u y hay ${falta.hay} disponibles.`);
}

async function resolverEnter(
  buscador: ReturnType<typeof useBuscadorVenta>,
  ticket: ReturnType<typeof useTicketMadre>,
  ventana: ReturnType<typeof useVentanaProducto>,
  sueltas: UnidadesSueltasHook,
  setAviso: (a: string | null) => void,
  // Lo que leyó la cámara; sin él, lo escrito en el buscador.
  leido?: string,
) {
  const q = (leido ?? buscador.texto).trim();
  if (!q) return;
  buscador.limpiar();
  const res = await buscador.leer(q);
  if (!res) return;
  const que = queHacerConEnter(res.r, res.consulta);
  if (que.tipo === 'lista') return buscador.mostrar(q, res.r, res.cantidad);
  if (que.tipo === 'aviso') return setAviso(que.texto);
  if (que.tipo === 'sumar') return sumarPiezas(ticket, sueltas, setAviso, que.producto, que.varianteId, que.presentacionId, res.cantidad, que.codigo, res.r.ubicaciones);
  ventana.abrir({ ...que, cantidadInicial: res.cantidad > 1 ? res.cantidad : undefined }, res.r.ubicaciones);
}

// Las formas de terminar la venta. Todas piden turno abierto; a crédito y el pedido, además, un cliente.
function accionesDeVenta(cobro: ReturnType<typeof useCobroVenta>, turnoId: string | undefined, resto: Omit<ContextoVenta, 'turnoId'>) {
  const c = turnoId ? { ...resto, turnoId } : null;
  const { clienteId } = resto;
  const nada = Promise.resolve(null);
  return {
    cobrar: (pagos: PagoVentaPayload[]) => (c ? cobro.cobrar(c, pagos) : nada),
    porRecaudar: (nota: string) => (c ? cobro.porRecaudar(c, nota) : nada),
    pedir: (d: PedidoValido) => (c && clienteId ? cobro.pedir({ ...c, clienteId }, d) : nada),
    fiar: (inicial: number) => (c && clienteId
      ? cobro.fiar({ turnoId: c.turnoId, ticket: c.ticket, inicial, clienteId, listaPrecioId: c.lista ?? null }) : nada),
  };
}

export function useVender(companyId: string) {
  const caja = useCaja(companyId);
  const { caja: datosCaja, turno } = caja.data;
  const ticket = useTicketMadre();
  const [aviso, setAviso] = useState<string | null>(null);
  const deVenta = useClienteDeVenta(companyId, ticket, setAviso);
  const { cliente, lista } = deVenta;
  const buscador = useBuscadorVenta(companyId, datosCaja?.id ?? null, lista);
  const cobro = useCobroVenta(companyId, ticket.piezas === 0);
  const sueltas = useUnidadesSueltas(ticket);
  const ventana = useVentanaProducto(ticket, sueltas);
  const combos = useCombosVenta(companyId, datosCaja?.id ?? null, ticket, lista);
  const bancos = useBancosVenta(companyId);
  const costos = useCostosVenta(companyId, ticket.grupos);
  const seleccionarCliente = (c: ClienteVenta | null) => { void deVenta.seleccionar(c, buscador.limpiar); };
  const alEnter = (leido?: string) => resolverEnter(buscador, ticket, ventana, sueltas, setAviso, leido);
  const elegirPresentacion = (p: ProductoMadre, pId: string) => {
    const ubs = buscador.resultado?.ubicaciones ?? [];
    if (p.variantes.length === 1 && p.variantes[0]) sumarPiezas(ticket, sueltas, setAviso, p, p.variantes[0].id, pId, buscador.cantidad, null, ubs);
    else ventana.abrir(abrirConTexto(p, buscador.texto, pId, buscador.cantidad), ubs);
    buscador.limpiar();
  };
  const elegir = (p: ProductoMadre) => {
    const simple = esProductoSimple(p);
    if (simple) return elegirPresentacion(p, simple.presentacionId);
    ventana.abrir(abrirConTexto(p, buscador.texto, null, buscador.cantidad), buscador.resultado?.ubicaciones ?? []);
    buscador.limpiar();
  };
  return {
    companyId, costos, puedeCobrar: ticket.puedeCobrar && !costos.frena && !deVenta.cambiando, caja, turno, ticket, sueltas, buscador, cobro, combos, bancos, cliente, cambiandoPrecios: deVenta.cambiando,
    seleccionarCliente, alEnter, elegir, elegirPresentacion, ...accionesDeVenta(cobro, turno?.id, { ticket: ticket.ticket, clienteId: cliente?.id, lista }),
    aviso, cerrarAviso: () => setAviso(null), abierta: ventana.abierta, cerrarVentana: ventana.cerrar, agregarDesdeVentana: ventana.agregar,
    terminarVenta: () => { ticket.vaciar(); deVenta.soltar(); buscador.limpiar(); cobro.cerrarError(); combos.recargar(); caja.recargar(); },
  };
}
