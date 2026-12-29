/**
 * ticketCombo.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los combos dentro del ticket: agregar uno ya armado
 *            («3 Barbacoa + 3 Picante pagadas, 1 Twist de regalo»),
 *            quitarlo entero y convertir sus piezas en líneas de cobro
 *            con su precio (regalo a Q0; combo de precio repartido).
 *
 * POR QUÉ EXISTE: docs/ERP_PUNTO_VENTA_ESTUDIO.md §15. Las piezas de un
 *            combo usan la misma existencia que las sueltas (no se vende
 *            dos veces la misma docena), pero se cobran aparte: no entran
 *            en la escala ni en la Forma A del producto madre.
 *
 * DEPENDE DE: lib/ticketMadre.ts, lib/lineasMadre.ts, lib/comboSchemas.ts
 * USADO EN:   hooks/useTicketMadre.ts, lib/cobroTicket.ts, components/erp/vender/*
 * ---------------------------------------------------------------
 */
import { combosQueQuedan, type Combo, type RolCombo } from '@/lib/comboSchemas';
import { CENTAVOS } from '@/lib/constants';
import { precioDe, precioMinimo } from '@/lib/lineasMadre';
import type { Presentacion, ProductoMadre } from '@/lib/madreSchemas';
import {
  agregarPieza, conProducto, disponible, presentacionDe, varianteDe,
  type Falta, type InstanciaCombo, type Pedido, type Pieza, type Ticket,
} from '@/lib/ticketMadre';

export interface PedidoCombo extends Pedido { productoId: string; rol: RolCombo }

// Cuántas faltan de cada papel (negativo = sobran) para `veces` combos.
export function faltanEnCombo(c: Combo, veces: number, pedidos: PedidoCombo[]): Record<RolCombo, number> {
  const suma = (rol: RolCombo) => pedidos.filter((x) => x.rol === rol).reduce((a, x) => a + x.cantidad, 0);
  return { paga: c.paga * veces - suma('paga'), regalo: c.regalo * veces - suma('regalo') };
}

export interface ComboAgregado { ticket: Ticket; falta: Falta | null; error: string | null }

// Todo o nada: si una pieza no alcanza, el ticket queda como estaba.
export function agregarCombo(t0: Ticket, c: Combo, productos: ProductoMadre[], pedidos: PedidoCombo[], veces: number): ComboAgregado {
  const f = faltanEnCombo(c, veces, pedidos);
  if (veces < 1 || f.paga !== 0 || f.regalo !== 0) return { ticket: t0, falta: null, error: 'El combo no está completo.' };
  const max = maxVecesCombo(t0, c);
  if (max !== null && veces > max) return { ticket: t0, falta: null, error: max === 0 ? 'Se alcanzó el máximo de este combo en la venta.' : `Caben ${max} más de este combo.` };
  const r = ponerPiezas(t0, c, productos, pedidos, veces);
  if (r.error || r.falta) return r;
  const g = lineasDeCombos(r.ticket).find((x) => x.instancia.no === t0.siguiente);
  if (g?.lineas.some((l) => l.precio === null)) {
    return { ticket: t0, falta: null, error: 'Este combo cuesta más que sus productos a precio de lista (o alguno no tiene precio). Revíselo en Combos.' };
  }
  return r;
}

function ponerPiezas(t0: Ticket, c: Combo, productos: ProductoMadre[], pedidos: PedidoCombo[], veces: number): ComboAgregado {
  const no = t0.siguiente;
  let t: Ticket = { ...t0, siguiente: t0.siguiente + 1 };
  for (const x of pedidos) {
    // La copia del ticket puede ser más nueva (vino de una búsqueda); la del combo, solo si no hay otra.
    const p = t.productos[x.productoId] ?? productos.find((y) => y.productoId === x.productoId);
    if (!p) return { ticket: t0, falta: null, error: 'Un producto del combo no está disponible. Abra el combo de nuevo.' };
    t = conProducto(t, p);
    for (let i = 0; i < x.cantidad; i++) {
      const r = agregarPieza(t, p, x.varianteId, x.presentacionId, 'busqueda', null, { no, rol: x.rol });
      if (!r.pieza) {
        const factor = presentacionDe(p, x.presentacionId)?.factor ?? 1;
        const variante = varianteDe(p, x.varianteId)?.nombre ?? p.nombre;
        return { ticket: t0, error: null, falta: { variante, hay: disponible(t, p, x.varianteId) + i * factor, lleva: x.cantidad * factor } };
      }
      t = r.ticket;
    }
  }
  return { ticket: { ...t, combos: [...t.combos, { no, combo: c, veces }] }, falta: null, error: null };
}

export const quitarCombo = (t: Ticket, no: number): Ticket => ({
  ...t, piezas: t.piezas.filter((x) => x.combo?.no !== no), combos: t.combos.filter((x) => x.no !== no),
});

export interface LineaCombo {
  producto: ProductoMadre;
  presentacion: Presentacion;
  varianteId: string | null;          // null = presentación surtida
  rol: RolCombo;
  cantidad: number;
  precio: number | null;              // por presentación; null = sin precio de lista
  centavos: number;
  componentes: Record<string, Record<string, number>>;   // sabor → bodega → unidades
}

export interface GrupoCombo { instancia: InstanciaCombo; lineas: LineaCombo[]; centavos: number }

interface Repartida { pz: Pieza; p: ProductoMadre; pres: Presentacion; centavos: number | null }

// Combo de precio: el total se reparte según el precio de lista real de esa cantidad
// (o el mínimo si no aplica). Así una escala mayorista lejana no bloquea un combo válido.
function repartir(i: InstanciaCombo, piezas: Repartida[]): Repartida[] {
  if (i.combo.modo !== 'precio') return piezas;
  const total = Math.round((i.combo.precio ?? 0) * CENTAVOS) * i.veces;
  const cantPorPres = new Map<string, number>();
  piezas.forEach((x) => cantPorPres.set(x.pres.id, (cantPorPres.get(x.pres.id) ?? 0) + 1));
  const tope = piezas.map((x) => {
    const v = x.pres.surtida ? null : x.pz.varianteId;
    const lista = precioDe(x.p, x.pres, v, cantPorPres.get(x.pres.id) ?? 1) ?? precioMinimo(x.p, x.pres, v) ?? 0;
    return Math.round(lista * CENTAVOS);
  });
  const suma = tope.reduce((a, b) => a + b, 0);
  if (suma < total || suma === 0) return piezas.map((x) => ({ ...x, centavos: null }));
  const parte = tope.map((t) => Math.floor((total * t) / suma));
  let sobra = total - parte.reduce((a, b) => a + b, 0);
  for (let k = 0; sobra > 0; k = (k + 1) % parte.length) {
    if ((parte[k] ?? 0) < (tope[k] ?? 0)) { parte[k] = (parte[k] ?? 0) + 1; sobra -= 1; }
  }
  return piezas.map((x, k) => ({ ...x, centavos: parte[k] ?? 0 }));
}

// Si el ítem del combo exige un sabor concreto, se conserva variant_id incluso en surtidas
// (33_combos.sql valida i.variant_id = p_variant).
function varianteCombo(i: InstanciaCombo, rol: RolCombo, pres: Presentacion, varianteId: string): string | null {
  const fijo = i.combo.items.some((x) => x.rol === rol && x.presentacionId === pres.id && x.varianteId === varianteId);
  return fijo || !pres.surtida ? varianteId : null;
}

function agruparCombo(i: InstanciaCombo, piezas: Repartida[]): LineaCombo[] {
  const lineas = new Map<string, LineaCombo>();
  for (const { pz, p, pres, centavos } of repartir(i, piezas)) {
    const rol = pz.combo?.rol ?? 'paga';
    const varianteId = varianteCombo(i, rol, pres, pz.varianteId);
    const llave = `${rol}:${pres.id}:${varianteId ?? ''}:${centavos ?? ''}`;
    let l = lineas.get(llave);
    if (!l) { l = { producto: p, presentacion: pres, varianteId, rol, cantidad: 0, precio: null, centavos: 0, componentes: {} }; lineas.set(llave, l); }
    l.cantidad += 1;
    const c = (l.componentes[pz.varianteId] ??= {});
    for (const [u, n] of Object.entries(pz.salidas)) c[u] = (c[u] ?? 0) + n;
    if (centavos !== null) l.precio = centavos / CENTAVOS;
  }
  // Combo regalo: las pagadas a precio de lista de su cantidad (como la base); el regalo a Q0.
  return [...lineas.values()].map((l) => {
    const precio = i.combo.modo === 'precio' ? l.precio : l.rol === 'regalo' ? 0 : precioDe(l.producto, l.presentacion, l.varianteId, l.cantidad);
    return { ...l, precio, centavos: precio === null ? 0 : Math.round(precio * CENTAVOS) * l.cantidad };
  });
}

export function lineasDeCombos(t: Ticket): GrupoCombo[] {
  return [...t.combos].reverse().map((instancia) => {
    const piezas = t.piezas.filter((x) => x.combo?.no === instancia.no).flatMap((pz) => {
      const p = t.productos[pz.productoId];
      const pres = p && presentacionDe(p, pz.presentacionId);
      return p && pres ? [{ pz, p, pres, centavos: null }] : [];
    });
    const lineas = agruparCombo(instancia, piezas);
    return { instancia, lineas, centavos: lineas.reduce((a, l) => a + l.centavos, 0) };
  });
}

// Los renglones de la ventana del combo: un renglón por sabor de cada presentación que entra.
// nombre: lo que se lee primero (el sabor, si hay varios); detalle: el producto y la presentación.
export interface RenglonCombo { clave: string; rol: RolCombo; producto: ProductoMadre; presentacion: Presentacion; varianteId: string; nombre: string; detalle: string }

export function renglonesCombo(c: Combo, productos: ProductoMadre[]): RenglonCombo[] {
  return c.items.flatMap((i) => {
    const p = productos.find((x) => x.productoId === i.productoId);
    const pres = p && presentacionDe(p, i.presentacionId);
    if (!p || !pres) return [];
    const sabores = p.variantes.filter((v) => i.varianteId === null || v.id === i.varianteId);
    return sabores.map((v) => ({
      clave: `${i.rol}:${pres.id}:${v.id}`, rol: i.rol, producto: p, presentacion: pres, varianteId: v.id,
      nombre: p.variantes.length > 1 ? v.nombre : p.nombre,
      detalle: p.variantes.length > 1 ? `${p.nombre} · ${pres.nombre}` : pres.nombre,
    }));
  });
}

// Cuántos combos más caben en este ticket: lo que queda (cupo o tope total) y el tope por venta,
// menos los que ya están en el ticket. null = sin tope.
export const combosEnTicket = (t: Ticket, c: Combo) => t.combos.filter((x) => x.combo.id === c.id).reduce((a, x) => a + x.veces, 0);

export function maxVecesCombo(t: Ticket, c: Combo): number | null {
  const ya = combosEnTicket(t, c);
  const topes = [combosQueQuedan(c), c.topeVenta].filter((n): n is number => n !== null);
  return topes.length ? Math.max(0, Math.min(...topes) - ya) : null;
}
