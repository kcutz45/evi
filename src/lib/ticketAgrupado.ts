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
import { lineaVendida, partirDescripcion, precioConUnidad, renglonVendido, type PresentacionVendida, type RenglonVenta } from '@/lib/textoVenta';
import type { SaleLineRow } from '@/types/ventas';

export interface LineaTicket80mm {
  titulo: string;
  detallePrecio?: string;
  sabores: string[];
  // Varias presentaciones o precios del mismo producto: cada una con su monto.
  renglones?: RenglonVenta[];
  subtotal: number;
}

// Una línea de la base con los sabores que lleva, ya escritos.
export interface LineaGuardada { linea: SaleLineRow; sabores: string[]; sabor: string | null }

const presDe = (l: SaleLineRow): PresentacionVendida => ({ nombre: partirDescripcion(l.description).presentacion, factor: Number(l.factor) || 1 });
const esRegalo = (l: SaleLineRow) => Number(l.unit_price) === 0 && Number(l.line_total) === 0;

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
export function agruparGuardadas(lineas: LineaGuardada[]): LineaTicket80mm[] {
  const grupos = new Map<string, LineaGuardada[]>();
  lineas.forEach((x, i) => {
    const clave = esRegalo(x.linea) ? `regalo-${i}` : partirDescripcion(x.linea.description).producto;
    grupos.set(clave, [...(grupos.get(clave) ?? []), x]);
  });
  return [...grupos.entries()].map(([producto, ls]) => (ls.length === 1 && ls[0] ? sola(ls[0]) : juntas(producto, ls)));
}
