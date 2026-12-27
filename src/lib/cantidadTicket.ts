/**
 * cantidadTicket.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Poner de una vez cuántas lleva una línea del ticket («35»),
 *            y cambiar los precios del ticket por los de otra lista.
 *
 * POR QUÉ EXISTE: Llegar a 35 con «+» tomaba 35 toques (prueba con
 *            cliente, 27-dic-2026). La línea se queda en su lugar y, si no
 *            alcanza la existencia, no cambia nada.
 *
 * DEPENDE DE: lib/ticketMadre.ts, lib/madreSchemas.ts
 * USADO EN:   hooks/useTicketMadre.ts, hooks/useClienteDeVenta.ts
 * ---------------------------------------------------------------
 */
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
  const quedan = t.piezas.filter((x) => suyas.has(x.id) && x.presentacionId === pres.id).slice(0, pedido.cantidad);
  const base = { ...t, piezas: [...resto, ...quedan] };
  const faltan = pedido.cantidad - quedan.length;
  if (disponible(base, p, pedido.varianteId) < faltan * pres.factor) return null;
  const r = agregarLista(base, p, [{ ...pedido, cantidad: faltan }], 'busqueda', null);
  if (r.falta) return null;
  return { ...r.ticket, piezas: [...resto.slice(0, lugar), ...r.ticket.piezas.slice(resto.length), ...resto.slice(lugar)] };
}

export const idsDeProductos = (t: Ticket): string[] => [...new Set(t.piezas.map((x) => x.productoId))];

// Los mismos productos con los precios de otra lista. null = falta alguno (no se mezclan dos listas).
export function conPrecios(t: Ticket, productos: ProductoMadre[]): Ticket | null {
  const nuevos = Object.fromEntries(productos.map((p) => [p.productoId, p]));
  return idsDeProductos(t).every((id) => nuevos[id]) ? { ...t, productos: nuevos } : null;
}
