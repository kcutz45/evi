/**
 * ticketMadre.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El ticket del punto de venta como «piezas»: cada pieza es
 *            1 presentación (1 docena, 1 bandeja, 1 unidad) de 1 sabor,
 *            con las bodegas de donde sale. Agregar, cambiar de
 *            presentación, quitar y ver cuánto queda disponible.
 *
 * POR QUÉ EXISTE: Es el motor que pasó la simulación (docs/simulacion_pos,
 *            ERP_PUNTO_VENTA_ESTUDIO.md §13): nunca deja existencia
 *            negativa en ninguna bodega, cada pieza saca exactamente su
 *            factor y una docena puede salir de dos bodegas en orden de
 *            recorrido. Funciones puras: devuelven un ticket nuevo.
 *
 * DEPENDE DE: lib/madreSchemas.ts, types/ventas.ts
 * USADO EN:   lib/lineasMadre.ts, lib/ticketCombo.ts, hooks/useTicketMadre.ts
 * ---------------------------------------------------------------
 */
import type { PrecioAMano } from '@/lib/precioManual';
import type { Combo, RolCombo } from '@/lib/comboSchemas';
import type { Presentacion, ProductoMadre, Ubicacion, Variante } from '@/lib/madreSchemas';
import type { ModoEntrada } from '@/types/ventas';

// Unidad suelta cuando ya va un fardo o caja: «pedido» = al precio del fardo; «aparte» = consumo, a precio normal.
export type Trato = 'pedido' | 'aparte';

export interface Pieza {
  id: number;
  productoId: string;
  varianteId: string;
  presentacionId: string;
  salidas: Record<string, number>;   // ubicación → unidades base
  modo: ModoEntrada;
  codigo: string | null;
  combo: { no: number; rol: RolCombo } | null;   // null = venta normal
  trato: Trato | null;                           // null = no hubo que preguntar
}

// Un combo agregado al ticket: «Combo Tortrix × 2». Sus piezas llevan su número.
export interface InstanciaCombo { no: number; combo: Combo; veces: number }

export interface Ticket {
  piezas: Pieza[];
  productos: Record<string, ProductoMadre>;   // lo último que mandó la base de cada madre
  ubicaciones: Ubicacion[];                    // en orden de recorrido (la caja primero)
  combos: InstanciaCombo[];
  siguiente: number;
  // Precio puesto a mano: producto → «presentación:sabor» → precio (lib/precioManual.ts).
  precios: Record<string, Record<string, PrecioAMano>>;
}

export interface Falta { variante: string; hay: number; lleva: number }

export const TICKET_VACIO: Ticket = { piezas: [], productos: {}, ubicaciones: [], combos: [], siguiente: 1, precios: {} };

export const presentacionDe = (p: ProductoMadre, id: string): Presentacion | undefined => p.presentaciones.find((x) => x.id === id);
export const varianteDe = (p: ProductoMadre, id: string): Variante | undefined => p.variantes.find((x) => x.id === id);
export const unidadDe = (p: ProductoMadre) => p.presentaciones.find((x) => x.factor === 1);
export const unSoloSabor = (p: ProductoMadre) => p.variantes.length === 1;

const sumar = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);

function usadas(t: Ticket, varianteId: string, ubicacion: string): number {
  return t.piezas.filter((x) => x.varianteId === varianteId).reduce((a, x) => a + (x.salidas[ubicacion] ?? 0), 0);
}

function recorrido(t: Ticket, v: Variante): string[] {
  const orden = t.ubicaciones.map((u) => u.id);
  return [...orden, ...Object.keys(v.existencias).filter((u) => !orden.includes(u))];
}

// Unidades base libres de un sabor: en una bodega o en todas.
export function disponible(t: Ticket, p: ProductoMadre, varianteId: string, ubicacion?: string): number {
  const v = varianteDe(p, varianteId);
  if (!v) return 0;
  const ubs = ubicacion ? [ubicacion] : recorrido(t, v);
  return ubs.reduce((a, u) => a + Math.max(0, (v.existencias[u] ?? 0) - usadas(t, varianteId, u)), 0);
}

// Saca n unidades en orden de recorrido; null si no alcanzan entre todas.
function asignar(t: Ticket, p: ProductoMadre, varianteId: string, n: number): Record<string, number> | null {
  const v = varianteDe(p, varianteId);
  if (!v || disponible(t, p, varianteId) < n) return null;
  const salidas: Record<string, number> = {};
  let falta = n;
  for (const u of recorrido(t, v)) {
    const toma = Math.min(falta, disponible(t, p, varianteId, u));
    if (toma > 0) { salidas[u] = toma; falta -= toma; }
    if (falta === 0) break;
  }
  return salidas;
}

export const conProducto = (t: Ticket, p: ProductoMadre): Ticket => ({ ...t, productos: { ...t.productos, [p.productoId]: p } });
export const conUbicaciones = (t: Ticket, ubicaciones: Ubicacion[]): Ticket => (ubicaciones.length ? { ...t, ubicaciones } : t);

export interface Agregado { ticket: Ticket; pieza: Pieza | null; falta: Falta | null }

export function agregarPieza(t0: Ticket, p: ProductoMadre, varianteId: string, presentacionId: string,
  modo: ModoEntrada, codigo: string | null, combo: Pieza['combo'] = null, trato: Trato | null = null): Agregado {
  const t = conProducto(t0, p);
  const pres = presentacionDe(p, presentacionId);
  if (!pres) return { ticket: t0, pieza: null, falta: null };
  const salidas = asignar(t, p, varianteId, pres.factor);
  if (!salidas) {
    const variante = varianteDe(p, varianteId)?.nombre ?? p.nombre;
    return { ticket: t, pieza: null, falta: { variante, hay: disponible(t, p, varianteId), lleva: pres.factor } };
  }
  const pieza: Pieza = { id: t.siguiente, productoId: p.productoId, varianteId, presentacionId, salidas, modo, codigo, combo, trato: pres.factor === 1 ? trato : null };
  return { ticket: { ...t, piezas: [...t.piezas, pieza], siguiente: t.siguiente + 1 }, pieza, falta: null };
}

// Un renglón de la ventana: «Barbacoa 3 docenas».
export interface Pedido { varianteId: string; presentacionId: string; cantidad: number; trato?: Trato | null }

// Varios renglones de una vez: todos o ninguno. Si uno no alcanza, dice cuánto había antes de agregar.
export function agregarLista(t0: Ticket, p: ProductoMadre, pedidos: Pedido[], modo: ModoEntrada, codigo: string | null): Agregado {
  let t = t0;
  let ultima: Pieza | null = null;
  for (const x of pedidos) {
    for (let i = 0; i < x.cantidad; i++) {
      const r = agregarPieza(t, p, x.varianteId, x.presentacionId, modo, codigo, null, x.trato ?? null);
      if (!r.pieza) {
        const factor = presentacionDe(p, x.presentacionId)?.factor ?? 1;
        const variante = varianteDe(p, x.varianteId)?.nombre ?? p.nombre;
        return { ticket: t0, pieza: null, falta: { variante, hay: disponible(t0, p, x.varianteId), lleva: x.cantidad * factor } };
      }
      t = r.ticket;
      ultima = r.pieza;
    }
  }
  return { ticket: t, pieza: ultima, falta: null };
}

export const quitarPieza = (t: Ticket, id: number): Ticket => ({ ...t, piezas: t.piezas.filter((x) => x.id !== id) });

// Quita varias piezas de golpe (ej. borrar una línea completa o todos los de un sabor).
export const quitarPiezas = (t: Ticket, ids: number[]): Ticket => {
  const borrar = new Set(ids);
  return { ...t, piezas: t.piezas.filter((x) => !borrar.has(x.id)) };
};

// Suma 1 pieza más del mismo producto, sabor y presentación directo desde el ticket.
export function sumarUno(t: Ticket, productoId: string, varianteId: string, presentacionId: string, trato: Trato | null = null): Agregado {
  const p = t.productos[productoId];
  if (!p) return { ticket: t, pieza: null, falta: null };
  return agregarPieza(t, p, varianteId, presentacionId, 'busqueda', null, null, trato);
}

// Devuelve lo que sobra empezando por la última bodega del recorrido.
function devolver(salidas: Record<string, number>, orden: string[], cuanto: number): Record<string, number> {
  const r = { ...salidas };
  let sobra = cuanto;
  for (const u of [...orden].reverse()) {
    const d = Math.min(sobra, r[u] ?? 0);
    if (d > 0) { r[u] = (r[u] ?? 0) - d; sobra -= d; }
    if (r[u] === 0) delete r[u];
  }
  return r;
}

// Cambia UNA pieza de presentación («era unidad», «pasar 1 a bandeja»); null si no alcanza.
export function cambiarPieza(t: Ticket, id: number, presentacionId: string): Ticket | null {
  const pieza = t.piezas.find((x) => x.id === id);
  const p = pieza && t.productos[pieza.productoId];
  const nueva = p && presentacionDe(p, presentacionId);
  if (!pieza || !p || !nueva) return null;
  const variante = varianteDe(p, pieza.varianteId);
  if (!variante) return null;
  const antes = sumar(pieza.salidas);
  let salidas = pieza.salidas;
  if (nueva.factor < antes) {
    salidas = devolver(pieza.salidas, recorrido(t, variante), antes - nueva.factor);
  } else if (nueva.factor > antes) {
    const extra = asignar(t, p, pieza.varianteId, nueva.factor - antes);
    if (!extra) return null;
    salidas = { ...pieza.salidas };
    for (const [u, n] of Object.entries(extra)) salidas[u] = (salidas[u] ?? 0) + n;
  }
  const cambiada = { ...pieza, presentacionId, salidas, trato: nueva.factor === 1 ? pieza.trato : null };
  return { ...t, piezas: t.piezas.map((x) => (x.id === id ? cambiada : x)) };
}

// Cambia TODAS las piezas indicadas a otra presentación (todo o nada si falta stock).
export function cambiarPiezas(t0: Ticket, ids: number[], presentacionId: string): Ticket | null {
  let t = t0;
  for (const id of ids) {
    const siguiente = cambiarPieza(t, id, presentacionId);
    if (!siguiente) return null;
    t = siguiente;
  }
  return t;
}
