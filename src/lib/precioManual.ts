/**
 * precioManual.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El precio que se le cambia a mano a un renglón del ticket: ponerlo y
 *            quitarlo.
 *
 * POR QUÉ EXISTE: El cliente (28-dic-2026) baja el precio de un producto al vender.
 *            La base solo acepta igual o menor que el de lista, y pide
 *            autorización si pasa el límite de descuento del rol (10, 34).
 *
 * DEPENDE DE: lib/ticketMadre.ts (tipo)
 * USADO EN:   lib/lineasMadre.ts, hooks/useTicketMadre.ts, components/erp/vender/CampoPrecio.tsx
 * ---------------------------------------------------------------
 */
import type { Ticket } from '@/lib/ticketMadre';

// Lo que va aparte lleva su propio precio. varianteId null = presentación surtida: un solo precio para todos sus sabores.
export const claveDePrecio = (presentacionId: string, varianteId: string | null, aparte = false): string =>
  `${presentacionId}:${varianteId ?? ''}${aparte ? ':aparte' : ''}`;

// Si la escala ya da un precio mejor que el escrito, se cobra la escala.
export const precioCobrado = (lista: number | null, aMano: number | undefined): number | null =>
  (lista !== null && aMano !== undefined && aMano < lista ? aMano : lista);

// precio null = volver al de lista.
export function conPrecioAMano(t: Ticket, productoId: string, claves: string[], precio: number | null): Ticket {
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
