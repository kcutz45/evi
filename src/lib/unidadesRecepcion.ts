/**
 * unidadesRecepcion.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuántas unidades entran por una línea de la recepción:
 *            lo pagado (100 fardos × 6 = 600 bolsas), cada bonificación
 *            (2 fardos × 6 = 12) y el total por producto (612 bolsas).
 *
 * POR QUÉ EXISTE: Al recibir se escribe por fardo o caja, pero al
 *            inventario entran unidades. Quien recibe quiere ver el
 *            número que va a contar en la bodega antes de guardar.
 *            Funciones puras.
 *
 * DEPENDE DE: lib/formatCurrency.ts (leerNumero), lib/inventario.ts
 * USADO EN:   components/erp/compras/recepcion/DesgloseUnidades.tsx,
 *             components/erp/compras/recepcion/TicketRecepcion.tsx
 * ---------------------------------------------------------------
 */
import { leerNumero } from '@/lib/formatCurrency';
import { nombreBase } from '@/lib/inventario';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';

export interface ParteUnidades {
  productoId: string;
  producto: string;
  cantidad: number;
  presentacion: string;
  factor: number;
  unidades: number;
  base: string;
  bonificacion: boolean;
}

export interface TotalUnidades {
  producto: string;
  unidades: number;
  base: string;
}

const redondear = (n: number) => Math.round(n * 1000) / 1000;

function parte(l: { presentacionId: string; cantidad: string }, p: Producto, bonificacion: boolean): ParteUnidades | null {
  const pres = p.presentaciones.find((x) => x.id === l.presentacionId);
  const cantidad = leerNumero(l.cantidad);
  if (!pres || cantidad === null || cantidad <= 0) return null;
  return {
    productoId: p.id, producto: p.nombre, cantidad, presentacion: pres.nombre.toLowerCase(), factor: pres.factor,
    unidades: redondear(cantidad * pres.factor), base: nombreBase(p).toLowerCase(), bonificacion,
  };
}

// Lo pagado primero y después cada bonificación con cantidad.
export function partesLinea(linea: LineaRecepcion, producto: Producto, porId: Map<string, Producto>): ParteUnidades[] {
  const pagado = parte(linea, producto, false);
  const bonos = linea.bonificaciones.flatMap((b) => {
    const p = porId.get(b.productoId);
    const x = p ? parte(b, p, true) : null;
    return x ? [x] : [];
  });
  return pagado ? [pagado, ...bonos] : bonos;
}

// Un total por producto: la bonificación del mismo producto se suma a lo pagado.
export function totalesPorProducto(partes: ParteUnidades[]): TotalUnidades[] {
  const porProducto = new Map<string, TotalUnidades>();
  for (const x of partes) {
    const t = porProducto.get(x.productoId);
    if (t) t.unidades = redondear(t.unidades + x.unidades);
    else porProducto.set(x.productoId, { producto: x.producto, unidades: x.unidades, base: x.base });
  }
  return [...porProducto.values()];
}

// «unidad» → «unidades», «bolsa» → «bolsas»; con 1 queda en singular.
export function enPlural(n: number, nombre: string): string {
  if (n === 1 || nombre.endsWith('s')) return nombre;
  return /[aeiouáéó]$/.test(nombre) ? `${nombre}s` : `${nombre}es`;
}

export const textoUnidades = (n: number, base: string) => `${n.toLocaleString('es-GT')} ${enPlural(n, base)}`;
