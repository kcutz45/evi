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
import { useCombosVenta } from '@/hooks/useCombosVenta';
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
) {
  const q = buscador.texto.trim();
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

// confirm_sale cobra con la lista del cliente: si cambia con productos en el ticket, los
// precios de la pantalla serían los de otra lista y el total no cuadraría al cobrar.
const otraLista = (lista: string | null, c: ClienteVenta | null) => (c?.listaPrecioId ?? null) !== lista;
const AVISO_OTRA_LISTA = 'Este cliente tiene otros precios. Vacíe el ticket, seleccione primero al cliente y vuelva a agregar los productos.';

// Al fiado (38): hace falta turno abierto y un cliente elegido.
const fiarCon = (fiar: (d: DatosFiado) => Promise<ResultadoFiado | null>, turnoId: string | undefined, t: Ticket,
  clienteId: string | undefined, lista: string | null) => (inicial: number) =>
  (turnoId && clienteId ? fiar({ turnoId, ticket: t, inicial, clienteId, listaPrecioId: lista }) : Promise.resolve(null));

export function useVender(companyId: string) {
  const caja = useCaja(companyId);
  const { caja: datosCaja, turno } = caja.data;
  const ticket = useTicketMadre();
  const [cliente, setCliente] = useState<ClienteVenta | null>(null);
  const lista = cliente?.listaPrecioId ?? null;
  const buscador = useBuscadorVenta(companyId, datosCaja?.id ?? null, lista);
  const cobro = useCobroVenta(companyId, ticket.piezas === 0);
  const ventana = useVentanaProducto(ticket);
  const combos = useCombosVenta(companyId, datosCaja?.id ?? null, ticket, lista);
  const bancos = useBancosVenta(companyId);
  const [clienteConfirmado, setClienteConfirmado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const seleccionarCliente = (c: ClienteVenta | null) => {
    if (otraLista(lista, c) && ticket.piezas > 0) return setAviso(AVISO_OTRA_LISTA);
    if (otraLista(lista, c)) buscador.limpiar();
    setCliente(c);
    setClienteConfirmado(true);
  };
  const alEnter = () => resolverEnter(buscador, ticket, ventana, setAviso);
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
    companyId, caja, turno, ticket, buscador, cobro, combos, bancos, cliente, clienteConfirmado,
    seleccionarCliente, alEnter, elegir, elegirPresentacion, fiar: fiarCon(cobro.fiar, turno?.id, ticket.ticket, cliente?.id, lista),
    aviso, cerrarAviso: () => setAviso(null), abierta: ventana.abierta, cerrarVentana: ventana.cerrar, agregarDesdeVentana: ventana.agregar,
    cobrar: (pagos: PagoVentaPayload[]) => (turno ? cobro.cobrar(turno.id, ticket.ticket, pagos, cliente?.id, lista) : Promise.resolve(null)),
    terminarVenta: () => { ticket.vaciar(); setCliente(null); setClienteConfirmado(false); buscador.limpiar(); cobro.cerrarError(); combos.recargar(); },
  };
}
