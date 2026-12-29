/**
 * precioManual.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El precio que se le cambia a mano a un renglón del ticket: ponerlo y
 *            quitarlo.
 *
 * POR QUÉ EXISTE: El cliente (28-dic-2026) cambia el precio de un producto al vender:
 *            más bajo (con autorización si pasa el límite de su rol) o más alto
 *            (59_precio_minimo.sql). Bajo el costo no se vende: lib/costoVenta.ts.
 *
 * DEPENDE DE: lib/ticketMadre.ts (tipo)
 * USADO EN:   lib/lineasMadre.ts, hooks/useTicketMadre.ts, components/erp/vender/CampoPrecio.tsx
 * ---------------------------------------------------------------
 */
import type { Ticket } from '@/lib/ticketMadre';

// Lo que va aparte lleva su propio precio. varianteId null = presentación surtida: un solo precio para todos sus sabores.
// sube: se puso más caro que el de lista. Sin esto no se sabría si, al cambiar la
// cantidad, la escala debe ganarle al precio escrito.
export interface PrecioAMano { precio: number; sube: boolean }

export const claveDePrecio = (presentacionId: string, varianteId: string | null, aparte = false): string =>
  `${presentacionId}:${varianteId ?? ''}${aparte ? ':aparte' : ''}`;

// Rebajado: si la escala ya da un precio mejor, se cobra la escala. Subido: se queda el escrito.
export function precioCobrado(lista: number | null, aMano: PrecioAMano | undefined): number | null {
  if (lista === null || !aMano) return lista;
  return aMano.sube ? Math.max(aMano.precio, lista) : Math.min(aMano.precio, lista);
}

// precio null = volver al de lista.
export function conPrecioAMano(t: Ticket, productoId: string, claves: string[], precio: PrecioAMano | null): Ticket {
  const suyos = { ...t.precios[productoId] };
  for (const k of claves) {
    if (precio === null) delete suyos[k];
    else suyos[k] = precio;
  }
  return { ...t, precios: { ...t.precios, [productoId]: suyos } };
}

// Al sacar un producto se olvida su precio: si vuelve a entrar, entra al de lista.
export function sinPreciosSobrantes(t: Ticket): Ticket {
  const quedan = new Set(t.piezas.map((x) => x.productoId));
  const claves = Object.keys(t.precios);
  if (claves.every((id) => quedan.has(id))) return t;
  return { ...t, precios: Object.fromEntries(Object.entries(t.precios).filter(([id]) => quedan.has(id))) };
}
