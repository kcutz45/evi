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
import { useCobroVenta, type ResultadoFiado } from '@/hooks/useCobroVenta';
import type { DatosFiado } from '@/lib/fiadoVenta';
import type { Ticket } from '@/lib/ticketMadre';
import { useClienteDeVenta } from '@/hooks/useClienteDeVenta';
import { useCombosVenta } from '@/hooks/useCombosVenta';
import { useProductosVista } from '@/hooks/useProductosVista';
import { useTicketMadre } from '@/hooks/useTicketMadre';
import { useVentanaProducto } from '@/hooks/useVentanaProducto';
import { esProductoSimple, extraerCantidad, queHacerConEnter, saborQueCoincide } from '@/lib/entradaVenta';
import type { ProductoMadre, Ubicacion } from '@/lib/madreSchemas';
import type { ClienteVenta, PagoVentaPayload } from '@/types/ventas';

function abrirConTexto(p: ProductoMadre, texto: string, presentacionId: string | null, cantidad: number) {
  const varianteId = saborQueCoincide(p, extraerCantidad(texto).consulta);
  return { producto: p, varianteId, presentacionId, codigo: null, cantidadInicial: cantidad > 1 ? cantidad : undefined };
}

function sumarPiezas(ticket: ReturnType<typeof useTicketMadre>, setAviso: (a: string | null) => void,
  p: ProductoMadre, vId: string, pId: string, cantidad: number, cod: string | null, ubs: Ubicacion[]) {
  ticket.recordar(p, ubs);
  const r = ticket.agregarLista(p, [{ varianteId: vId, presentacionId: pId, cantidad }], cod);
  if (r.falta) setAviso(`${r.falta.variante}: pediste ${r.falta.lleva} u y hay ${r.falta.hay} disponibles.`);
}

async function resolverEnter(
  buscador: ReturnType<typeof useBuscadorVenta>,
  ticket: ReturnType<typeof useTicketMadre>,
  ventana: ReturnType<typeof useVentanaProducto>,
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
  if (que.tipo === 'sumar') return sumarPiezas(ticket, setAviso, que.producto, que.varianteId, que.presentacionId, res.cantidad, que.codigo, res.r.ubicaciones);
  ventana.abrir({ ...que, cantidadInicial: res.cantidad > 1 ? res.cantidad : undefined }, res.r.ubicaciones);
}

// Tocado en la lista a la vista: con una sola presentación suma uno; si no, pregunta cuál y cuántas.
function elegirTocado(ticket: ReturnType<typeof useTicketMadre>, ventana: ReturnType<typeof useVentanaProducto>,
  setAviso: (a: string | null) => void, p: ProductoMadre, ubs: Ubicacion[]) {
  const simple = esProductoSimple(p);
  if (simple) return sumarPiezas(ticket, setAviso, p, simple.varianteId, simple.presentacionId, 1, null, ubs);
  ventana.abrir({ producto: p, varianteId: null, presentacionId: null, codigo: null }, ubs);
}

// Al fiado (38): hace falta turno abierto y un cliente elegido.
const fiarCon = (fiar: (d: DatosFiado) => Promise<ResultadoFiado | null>, turnoId: string | undefined, t: Ticket,
  clienteId: string | undefined, lista: string | null) => (inicial: number) =>
  (turnoId && clienteId ? fiar({ turnoId, ticket: t, inicial, clienteId, listaPrecioId: lista }) : Promise.resolve(null));

export function useVender(companyId: string) {
  const caja = useCaja(companyId);
  const { caja: datosCaja, turno } = caja.data;
  const ticket = useTicketMadre();
  const [aviso, setAviso] = useState<string | null>(null);
  const deVenta = useClienteDeVenta(companyId, ticket, setAviso);
  const { cliente, lista } = deVenta;
  const buscador = useBuscadorVenta(companyId, datosCaja?.id ?? null, lista);
  const cobro = useCobroVenta(companyId, ticket.piezas === 0);
  const ventana = useVentanaProducto(ticket);
  const combos = useCombosVenta(companyId, datosCaja?.id ?? null, ticket, lista);
  const bancos = useBancosVenta(companyId);
  const vista = useProductosVista(companyId, lista);
  const seleccionarCliente = (c: ClienteVenta | null) => { void deVenta.seleccionar(c, buscador.limpiar); };
  const alEnter = (leido?: string) => resolverEnter(buscador, ticket, ventana, setAviso, leido);
  const elegirPresentacion = (p: ProductoMadre, pId: string) => {
    const ubs = buscador.resultado?.ubicaciones ?? [];
    if (p.variantes.length === 1 && p.variantes[0]) sumarPiezas(ticket, setAviso, p, p.variantes[0].id, pId, buscador.cantidad, null, ubs);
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
    vista, elegirDeVista: (p: ProductoMadre) => elegirTocado(ticket, ventana, setAviso, p, combos.ubicaciones),
    companyId, caja, turno, ticket, buscador, cobro, combos, bancos, cliente, cambiandoPrecios: deVenta.cambiando,
    seleccionarCliente, alEnter, elegir, elegirPresentacion, fiar: fiarCon(cobro.fiar, turno?.id, ticket.ticket, cliente?.id, lista),
    aviso, cerrarAviso: () => setAviso(null), abierta: ventana.abierta, cerrarVentana: ventana.cerrar, agregarDesdeVentana: ventana.agregar,
    cobrar: (pagos: PagoVentaPayload[]) => (turno ? cobro.cobrar(turno.id, ticket.ticket, pagos, cliente?.id, lista) : Promise.resolve(null)),
    terminarVenta: () => { ticket.vaciar(); deVenta.soltar(); buscador.limpiar(); cobro.cerrarError(); combos.recargar(); vista.recargar(); },
  };
}
