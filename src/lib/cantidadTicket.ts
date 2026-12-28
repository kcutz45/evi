/**
 * cantidadTicket.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Poner de una vez cuántas lleva una línea del ticket («35»),
 *            quitar o contar por presentación (un fardo, no una unidad)
 *            y cambiar los precios del ticket por los de otra lista.
 *
 * POR QUÉ EXISTE: Llegar a 35 con «+» tomaba 35 toques (prueba con
 *            cliente, 27-dic-2026). La línea se queda en su lugar y, si no
 *            alcanza la existencia, no cambia nada.
 *
 * DEPENDE DE: lib/ticketMadre.ts, lib/madreSchemas.ts
 * USADO EN:   hooks/useTicketMadre.ts, hooks/useClienteDeVenta.ts, components/erp/vender/LineaMadre.tsx
 * ---------------------------------------------------------------
 */
import type { LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import { agregarLista, disponible, presentacionDe, type Pedido, type Ticket } from '@/lib/ticketMadre';

// ids: las piezas que hoy forman la línea. null = no alcanza la existencia.
export function conCantidad(t: Ticket, ids: number[], productoId: string, pedido: Pedido): Ticket | null {
  const p = t.productos[productoId];
  const pres = p && presentacionDe(p, pedido.presentacionId);
  if (!p || !pres) return null;
  const suyas = new Set(ids);
  const lugar = t.piezas.findIndex((x) => suyas.has(x.id));
  if (lugar < 0) return null;
  const resto = t.piezas.filter((x) => !suyas.has(x.id));
  // Si era «aparte» o «al pedido», lo sigue siendo al cambiar la cantidad.
  const trato = pedido.trato ?? t.piezas[lugar]?.trato ?? null;
  const quedan = t.piezas.filter((x) => suyas.has(x.id) && x.presentacionId === pres.id && x.varianteId === pedido.varianteId).slice(0, pedido.cantidad);
  const base = { ...t, piezas: [...resto, ...quedan] };
  const faltan = pedido.cantidad - quedan.length;
  if (disponible(base, p, pedido.varianteId) < faltan * pres.factor) return null;
  const r = agregarLista(base, p, [{ ...pedido, cantidad: faltan, trato }], 'busqueda', null);
  if (r.falta) return null;
  return { ...r.ticket, piezas: [...resto.slice(0, lugar), ...r.ticket.piezas.slice(resto.length), ...resto.slice(lugar)] };
}

export const idsDeProductos = (t: Ticket): string[] => [...new Set(t.piezas.map((x) => x.productoId))];

// Los mismos productos con los precios de otra lista; los puestos a mano eran para el cliente anterior. null = falta alguno (no se mezclan dos listas).
export function conPrecios(t: Ticket, productos: ProductoMadre[]): Ticket | null {
  const nuevos = Object.fromEntries(productos.map((p) => [p.productoId, p]));
  return idsDeProductos(t).every((id) => nuevos[id]) ? { ...t, productos: nuevos, precios: {} } : null;
}

// Las piezas de UNA presentación de la línea, para quitarla con «−»: un fardo cobrado puede ser una
// pieza de fardo o 6 unidades sueltas que se agruparon. Van al final y siempre completas.
export function piezasDeUna(l: LineaCobro): number[] {
  const ids: number[] = [];
  let unidades = 0;
  for (const x of [...l.piezas].reverse()) {
    if (unidades >= l.presentacion.factor) break;
    ids.push(x.id);
    unidades += l.producto.presentaciones.find((y) => y.id === x.presentacionId)?.factor ?? l.presentacion.factor;
  }
  return ids;
}

// Unidades base que lleva el cliente entre todas las presentaciones.
export const unidadesDe = (ls: LineaCobro[]) => ls.reduce((a, l) => a + l.cantidad * l.presentacion.factor, 0);
