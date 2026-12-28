/**
 * preciosMadre.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Qué precio toca: por lista, variante y cantidad, y el de una unidad
 *            que se suma a un pedido por fardo o caja.
 *
 * POR QUÉ EXISTE: Salió de lib/lineasMadre.ts. El proporcional («1 unidad al precio del fardo») es
 *            regla del dueño (28-dic-2026) y se calcula igual en 57_unidades_sueltas.sql.
 *
 * DEPENDE DE: lib/constants.ts, lib/madreSchemas.ts
 * USADO EN:   lib/lineasMadre.ts (lo vuelve a exportar), lib/unidadesSueltas.ts
 * ---------------------------------------------------------------
 */
import { CENTAVOS } from '@/lib/constants';
import type { Escala, Presentacion, ProductoMadre } from '@/lib/madreSchemas';

function escalas(p: ProductoMadre, pres: Presentacion, varianteId: string | null): Escala[] {
  const propio = varianteId && p.preciosSabor.find((x) => x.varianteId === varianteId && x.presentacionId === pres.id);
  return propio ? propio.precios : pres.precios;
}

// El precio más bajo de sus escalas: el tope seguro de una pieza de combo de precio, cualquiera sea
// la cantidad de la línea (la base no deja cobrar arriba de la lista).
export function precioMinimo(p: ProductoMadre, pres: Presentacion, varianteId: string | null): number | null {
  const ps = escalas(p, pres, varianteId).map((x) => x.precio);
  return ps.length ? Math.min(...ps) : null;
}

export function precioDe(p: ProductoMadre, pres: Presentacion, varianteId: string | null, cantidad: number): number | null {
  const e = escalas(p, pres, varianteId).filter((x) => x.desde <= cantidad).sort((a, b) => b.desde - a.desde)[0];
  return e ? e.precio : null;
}

// Con cuánto se busca la escala: la de 1 cuenta TODAS las unidades del producto, también las que van en
// blíster o caja (3 blísteres de 10 + 5 = 35). Las demás, su propia cantidad. Igual en 54_precio_por_cliente.sql.
export const enEscala = (pres: Presentacion, dePresentacion: number, unidades: number): number =>
  (pres.factor === 1 ? Number(unidades.toFixed(3)) : dePresentacion);

export interface Empaque { pres: Presentacion; cantidad: number }

// Fardo de 6 a Q88.00 → Q14.67 la unidad. Con varios empaques, el que le salga mejor. null = ninguno tiene precio.
export function precioProporcional(p: ProductoMadre, empaques: Empaque[], varianteId: string): number | null {
  const centavos = empaques.flatMap(({ pres, cantidad }) => {
    const precio = pres.factor > 1 ? precioDe(p, pres, pres.surtida ? null : varianteId, cantidad) : null;
    const cada = precio === null ? 0 : Math.round(Math.round(precio * CENTAVOS) / pres.factor);
    return cada > 0 ? [cada] : [];
  });
  return centavos.length ? Math.min(...centavos) / CENTAVOS : null;
}

// Nunca más caro que su precio de lista.
export const elMenor = (a: number | null, b: number | null): number | null => (a === null || b === null ? a : Math.min(a, b));
