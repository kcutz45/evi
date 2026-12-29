/**
 * ticketAgrupado.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las líneas guardadas de una venta, juntas por producto, para
 *            reimprimir el comprobante igual que al cobrar.
 *
 * POR QUÉ EXISTE: Dos variantes del mismo producto con distinto precio
 *            salían como dos productos (prueba con cliente, 27-dic-2026).
 *
 * DEPENDE DE: lib/textoVenta.ts, lib/constants.ts
 * USADO EN:   lib/ticketImpresion.ts
 * ---------------------------------------------------------------
 */
import { CENTAVOS } from '@/lib/constants';
import { cantidadConUnidad, lineaVendida, partirDescripcion, precioConUnidad, renglonVendido, type PresentacionVendida, type RenglonVenta } from '@/lib/textoVenta';
import type { Ubicacion } from '@/lib/madreSchemas';
import { textoTomarDe, type Salida } from '@/lib/tomarDe';
import type { SaleLineComponentRow, SaleLineRow } from '@/types/ventas';

export interface LineaTicket80mm {
  titulo: string;
  detallePrecio?: string;
  sabores: string[];
  // Varias presentaciones o precios del mismo producto: cada una con su monto.
  renglones?: RenglonVenta[];
  // De qué bodega o tienda se toma; solo si se vende desde varias.
  tomar?: string;
  subtotal: number;
}

// Una línea de la base con los sabores que lleva, ya escritos.
export interface LineaGuardada { linea: SaleLineRow; sabores: string[]; sabor: string | null; salidas: Salida[] }

// Con qué se escribe «Tomar de…» en una venta ya guardada.
export interface LugaresVenta { ubicaciones: Ubicacion[]; sabor: (varianteId: string) => string }

// De dónde salió la venta; sin ubicaciones no se escribe.
export interface LugaresGuardados { salidas: Salida[]; ubicaciones: Ubicacion[] }

// Unidades sueltas de cada sabor que lleva la línea.
export const baseDeLinea = (l: SaleLineRow, comps: SaleLineComponentRow[]): [string, number][] =>
  (comps.length > 0 ? comps.map((c) => [c.variant_id, Number(c.base_qty)]) : l.variant_id ? [[l.variant_id, Number(l.quantity) * Number(l.factor)]] : []);

const presDe = (l: SaleLineRow): PresentacionVendida => ({ nombre: partirDescripcion(l.description).presentacion, factor: Number(l.factor) || 1 });
const esRegalo = (l: SaleLineRow) => Number(l.unit_price) === 0 && Number(l.line_total) === 0;

// La base guarda unidades sueltas: se llaman como la presentación de una, si está en el ticket.
function tomar(lineas: LineaGuardada[], l: LugaresVenta): string | undefined {
  const base = lineas.map((x) => presDe(x.linea)).find((p) => p.factor === 1) ?? { nombre: 'Unidad', factor: 1 };
  return textoTomarDe(lineas.flatMap((x) => x.salidas), l.ubicaciones, { cantidad: (n) => cantidadConUnidad(n, base), sabor: l.sabor });
}

function sola({ linea: l, sabores }: LineaGuardada): LineaTicket80mm {
  const pres = presDe(l);
  return {
    titulo: lineaVendida(Number(l.quantity), pres, partirDescripcion(l.description).producto),
    detallePrecio: esRegalo(l) ? 'Regalo de promoción' : precioConUnidad(Number(l.unit_price), pres),
    sabores,
    subtotal: Number(l.line_total),
  };
}

function juntas(producto: string, lineas: LineaGuardada[]): LineaTicket80mm {
  return {
    titulo: producto,
    sabores: [],
    renglones: lineas.map(({ linea: l, sabores, sabor }) =>
      renglonVendido(Number(l.quantity), presDe(l), Number(l.unit_price), Number(l.line_total), sabor ? [sabor] : sabores)),
    subtotal: lineas.reduce((a, x) => a + Math.round(Number(x.linea.line_total) * CENTAVOS), 0) / CENTAVOS,
  };
}

// Los regalos de un combo quedan aparte: se leen como regalo, no como parte del producto.
export function agruparGuardadas(lineas: LineaGuardada[], lugares: LugaresVenta): LineaTicket80mm[] {
  const grupos = new Map<string, LineaGuardada[]>();
  lineas.forEach((x, i) => {
    const clave = esRegalo(x.linea) ? `regalo-${i}` : partirDescripcion(x.linea.description).producto;
    grupos.set(clave, [...(grupos.get(clave) ?? []), x]);
  });
  return [...grupos.entries()].map(([producto, ls]) => ({
    ...(ls.length === 1 && ls[0] ? sola(ls[0]) : juntas(producto, ls)), tomar: tomar(ls, lugares),
  }));
}
