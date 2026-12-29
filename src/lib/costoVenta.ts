/**
 * costoVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Saber si un renglón de la venta se está cobrando por debajo de lo que costó.
 *
 * POR QUÉ EXISTE: Regla del dueño (28-dic-2026): bajo el costo no se vende. La base lo
 *            rechaza (59_precio_minimo.sql); aquí se avisa antes de cobrar.
 *
 * DEPENDE DE: lib/lineasMadre.ts, lib/constants.ts
 * USADO EN:   hooks/useCostosVenta.ts
 * ---------------------------------------------------------------
 */
import { CENTAVOS } from '@/lib/constants';
import type { LineaCobro } from '@/lib/lineasMadre';

// Costo promedio por unidad de cada variante.
export type Costos = Record<string, number>;

// Medio centavo de una suma con decimales no debe frenar una venta.
const TOLERANCIA = 1e-6;

// Sin costo conocido no se frena: la base tiene la última palabra.
export function bajoCosto(l: LineaCobro, costos: Costos): boolean {
  if (l.precio === null) return false;
  const costo = Object.entries(l.sabores).reduce((a, [v, n]) => a + n * (costos[v] ?? 0), 0);
  return l.centavos < Math.round(costo * CENTAVOS - TOLERANCIA);
}
