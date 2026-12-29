/**
 * lineasMadre.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Convierte las piezas del ticket (fuera de combos) en líneas
 *            de cobro por producto madre, con sus sabores y bodegas, y
 *            calcula sus precios en centavos. El total y lo que se manda
 *            a confirm_sale están en lib/cobroTicket.ts.
 *
 * POR QUÉ EXISTE: Forma A (decidida con el dueño): las unidades sueltas
 *            que completan una presentación mayor se cobran como ella
 *            (14 golosinas de Q1 = 1 docena Q10 + 2 unidades Q2), solo si al
 *            cliente le sale más barato que la escala de sueltas. Para
 *            que la base cobre lo mismo, la docena se MANDA como docena.
 *
 *            Las unidades «aparte» (consumo) van en su propia línea, a precio
 *            normal: no arman fardo ni cuentan para la escala.
 *
 * DEPENDE DE: lib/ticketMadre.ts, lib/preciosMadre.ts, lib/madreSchemas.ts
 * USADO EN:   hooks/useTicketMadre.ts, lib/cobroTicket.ts, lib/ticketCombo.ts, components/erp/vender/*
 * ---------------------------------------------------------------
 */
import { CENTAVOS } from '@/lib/constants';
import { claveDePrecio, precioCobrado, type PrecioAMano } from '@/lib/precioManual';
import type { Presentacion, ProductoMadre } from '@/lib/madreSchemas';
import { elMenor, enEscala, precioDe, precioProporcional, type Empaque } from '@/lib/preciosMadre';
import { varianteDe, type Pieza, type Ticket, type Trato } from '@/lib/ticketMadre';

export { enEscala, precioDe, precioMinimo } from '@/lib/preciosMadre';

// Una línea de cobro: N de una presentación, con lo que lleva cada sabor y bodega.
export interface LineaCobro {
  producto: ProductoMadre;
  presentacion: Presentacion;
  varianteId: string | null;            // null = surtida (varios sabores)
  cantidad: number;
  componentes: Record<string, Record<string, number>>;   // sabor → bodega → unidades
  sabores: Record<string, number>;      // sabor → unidades base
  precio: number | null;
  precioLista: number | null;           // el que toca por su lista y cantidad, sin tocarlo a mano
  centavos: number;
  primera: Pieza;
  trato: Trato | null;                  // solo en unidades sueltas (lib/ticketMadre.ts)
  piezas: Pieza[];                      // todas las que forman la línea (para cambiar o quitar por sabor)
}

interface Grupo { pres: Presentacion; varianteId: string | null; piezas: Pieza[]; unidades: Pieza[][] }

// Lo que decide el precio de un renglón. empaques: solo si sus unidades van al precio del fardo.
interface Cobro { escala: number; aMano: Record<string, PrecioAMano>; trato: Trato | null; empaques: Empaque[] }

// ¿Conviene cobrar `pres` en vez de sus unidades sueltas? Compara el costo real de
// los bloques armables (con su escala) contra las mismas unidades sueltas.
function convieneMayor(p: ProductoMadre, pres: Presentacion, unidad: Presentacion, sueltas: number, unidades: number): boolean {
  const bloques = Math.max(1, Math.floor(sueltas / pres.factor));
  const mayor = precioDe(p, pres, null, bloques);
  const suelta = precioDe(p, unidad, null, enEscala(unidad, sueltas, unidades));
  return mayor !== null && (suelta === null || mayor < suelta * pres.factor);
}

// Forma A: de las sueltas, arma presentaciones mayores (surtidas mezclan sabores; cerradas, no).
function armarMayores(p: ProductoMadre, unidad: Presentacion, sueltas: Pieza[], unidades: number): { grupos: Grupo[]; quedan: Pieza[] } {
  let quedan = [...sueltas];
  const grupos: Grupo[] = [];
  const mayores = p.presentaciones.filter((x) => x.factor > 1 && convieneMayor(p, x, unidad, sueltas.length, unidades)).sort((a, b) => b.factor - a.factor);
  for (const pres of mayores) {
    const llaves = pres.surtida ? [null] : [...new Set(quedan.map((x) => x.varianteId))];
    for (const v of llaves) {
      const g: Grupo = { pres, varianteId: v, piezas: [], unidades: [] };
      let candidatas = quedan.filter((x) => v === null || x.varianteId === v);
      while (candidatas.length >= pres.factor) {
        const bloque = candidatas.slice(0, pres.factor);
        g.unidades.push(bloque);
        quedan = quedan.filter((x) => !bloque.includes(x));
        candidatas = candidatas.slice(pres.factor);
      }
      if (g.unidades.length) grupos.push(g);
    }
  }
  return { grupos, quedan };
}

function agrupar(p: ProductoMadre, piezas: Pieza[]): Grupo[] {
  const grupos: Grupo[] = [];
  for (const pz of piezas) {
    const pres = p.presentaciones.find((x) => x.id === pz.presentacionId);
    if (!pres) continue;
    const v = pres.surtida ? null : pz.varianteId;
    let g = grupos.find((x) => x.pres.id === pres.id && x.varianteId === v);
    if (!g) { g = { pres, varianteId: v, piezas: [], unidades: [] }; grupos.push(g); }
    g.piezas.push(pz);
  }
  return grupos;
}

function fusionar(grupos: Grupo[]): Grupo[] {
  const out: Grupo[] = [];
  for (const g of grupos) {
    const ya = out.find((x) => x.pres.id === g.pres.id && x.varianteId === g.varianteId);
    if (ya) { ya.piezas.push(...g.piezas); ya.unidades.push(...g.unidades); } else out.push({ ...g, piezas: [...g.piezas], unidades: [...g.unidades] });
  }
  return out;
}

// escala: cuántas de esa presentación lleva el madre sumando todos los sabores (12 bolsas de 4 sabores = 12).
function aLinea(p: ProductoMadre, g: Grupo, { escala, aMano, trato, empaques }: Cobro): LineaCobro[] {
  const componentes: LineaCobro['componentes'] = {};
  const sabores: Record<string, number> = {};
  // Los sabores se cuentan en unidades («Barbacoa 6 · Picante 12» dentro de 2 docenas).
  const poner = (pz: Pieza) => {
    const c = (componentes[pz.varianteId] ??= {});
    for (const [u, n] of Object.entries(pz.salidas)) {
      c[u] = (c[u] ?? 0) + n;
      sabores[pz.varianteId] = (sabores[pz.varianteId] ?? 0) + n;
    }
  };
  g.piezas.forEach(poner);
  g.unidades.forEach((bloque) => bloque.forEach(poner));
  const cantidad = g.piezas.length + g.unidades.length;
  const normal = precioDe(p, g.pres, g.varianteId, escala);
  const precioLista = trato === 'pedido' && g.varianteId ? elMenor(normal, precioProporcional(p, empaques, g.varianteId)) : normal;
  const precio = precioCobrado(precioLista, aMano[claveDePrecio(g.pres.id, g.varianteId, trato === 'aparte')]);
  const primera = g.piezas[0] ?? g.unidades[0]?.[0];
  if (!primera) return [];
  return [{ producto: p, presentacion: g.pres, varianteId: g.varianteId, cantidad, componentes, sabores, precio, precioLista, trato,
    centavos: precio === null ? 0 : Math.round(precio * CENTAVOS) * cantidad, primera,
    piezas: [...g.piezas, ...g.unidades.flat()] }];
}

const factorDe = (p: ProductoMadre, x: Pieza) => p.presentaciones.find((y) => y.id === x.presentacionId)?.factor ?? 0;

// Aparte / consumo: su propia cantidad y su propio renglón.
function lineasAparte(p: ProductoMadre, piezas: Pieza[], aMano: Record<string, PrecioAMano>): LineaCobro[] {
  return agrupar(p, piezas).flatMap((g) => aLinea(p, g, { escala: piezas.length, aMano, trato: 'aparte', empaques: [] }));
}

function lineasDelPedido(p: ProductoMadre, suyas: Pieza[], aMano: Record<string, PrecioAMano>): LineaCobro[] {
  const unidad = p.presentaciones.find((x) => x.factor === 1);
  const unidades = suyas.reduce((a, x) => a + factorDe(p, x), 0);
  const sueltas = unidad ? suyas.filter((x) => x.presentacionId === unidad.id) : [];
  // Con precio puesto a mano, las unidades se quedan como unidades: no se arman en fardo.
  const libre = unidad && !p.variantes.some((v) => aMano[claveDePrecio(unidad.id, v.id)] !== undefined);
  const { grupos: armados, quedan } = unidad && libre ? armarMayores(p, unidad, sueltas, unidades) : { grupos: [], quedan: sueltas };
  const resto = agrupar(p, [...suyas.filter((x) => !sueltas.includes(x)), ...quedan]);
  const grupos = fusionar([...armados, ...resto]);
  const porPres = (id: string) => grupos.filter((g) => g.pres.id === id).reduce((a, g) => a + g.piezas.length + g.unidades.length, 0);
  // Una sola respuesta por producto: si se sumaron al pedido, todas sus unidades van a ese precio.
  const alPedido = sueltas.some((x) => x.trato === 'pedido');
  const empaques = p.presentaciones.filter((x) => x.factor > 1).map((pres) => ({ pres, cantidad: porPres(pres.id) })).filter((x) => x.cantidad > 0);
  return grupos.flatMap((g) => aLinea(p, g, {
    escala: enEscala(g.pres, porPres(g.pres.id), unidades), aMano, empaques, trato: alPedido && g.pres.factor === 1 ? 'pedido' : null,
  })).sort((a, b) => b.presentacion.factor - a.presentacion.factor);
}

// Las líneas de un madre, de la presentación mayor a la menor y al final lo que va aparte.
export function lineasDe(t: Ticket, productoId: string): LineaCobro[] {
  const p = t.productos[productoId];
  if (!p) return [];
  const suyas = t.piezas.filter((x) => x.productoId === productoId && !x.combo);   // los combos se cobran aparte
  const aMano = t.precios[productoId] ?? {};
  return [
    ...lineasDelPedido(p, suyas.filter((x) => x.trato !== 'aparte'), aMano),
    ...lineasAparte(p, suyas.filter((x) => x.trato === 'aparte'), aMano),
  ];
}

// Madres en el orden en que entraron (lo último leído, arriba).
export function madresDelTicket(t: Ticket): string[] {
  return [...new Set([...t.piezas].reverse().filter((x) => !x.combo).map((x) => x.productoId))];
}

// Para mostrar como en papel: una línea por presentación y precio (si dos sabores
// tienen precio distinto, quedan separados para que cantidad × precio siempre cuadre).
export function porPresentacion(ls: LineaCobro[]): LineaCobro[] {
  const out: LineaCobro[] = [];
  for (const l of ls) {
    const ya = out.find((x) => x.presentacion.id === l.presentacion.id && x.precio === l.precio && x.trato === l.trato);
    if (!ya) { out.push({ ...l, sabores: { ...l.sabores }, piezas: [...l.piezas] }); continue; }
    ya.cantidad += l.cantidad;
    ya.centavos += l.centavos;
    ya.piezas.push(...l.piezas);
    for (const [v, n] of Object.entries(l.sabores)) ya.sabores[v] = (ya.sabores[v] ?? 0) + n;
  }
  return out;
}

// «Barbacoa 3» si son docenas completas; si no, en unidades («Barbacoa 7 u»).
export const enPresentacion = (unidades: number, factor: number) => (unidades % factor === 0 ? `${unidades / factor}` : `${unidades} u`);

export const todasLasLineas = (t: Ticket) => madresDelTicket(t).flatMap((id) => lineasDe(t, id));
export const totalDeLineas = (ls: LineaCobro[]) => ls.reduce((a, l) => a + l.centavos, 0) / CENTAVOS;
export const nombreSabor = (p: ProductoMadre, id: string) => varianteDe(p, id)?.nombre ?? '';
// Para la lista del buscador: unidades en todas las bodegas y el precio de la presentación más chica.
export const existenciaTotal = (p: ProductoMadre) =>
  p.variantes.reduce((a, v) => a + Object.values(v.existencias).reduce((x, y) => x + y, 0), 0);

export function precioDesde(p: ProductoMadre): { precio: number; presentacion: string } | null {
  const pres = [...p.presentaciones].sort((a, b) => a.factor - b.factor).find((x) => x.precios.length > 0);
  const escala = pres?.precios[0];
  return pres && escala ? { precio: escala.precio, presentacion: pres.nombre } : null;
}
