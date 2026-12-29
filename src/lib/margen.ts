/**
 * margen.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuánto se gana por presentación (precio − costo) y si una
 *            presentación grande sale más cara que llevar las sueltas
 *            con su escala.
 *
 * POR QUÉ EXISTE: La ficha del producto sirve para decidir precios. En
 *            las pruebas aparecieron dos trampas: vender casi al costo
 *            sin notarlo, y una Docena a Q120 cuando 12 bolsas sueltas,
 *            con la escala "desde 12", salen a Q114.
 *
 * DEPENDE DE: lib/constants.ts, lib/formatCurrency.ts, lib/catalogo.ts
 * USADO EN:   components/erp/productos/CostoProducto.tsx,
 *             components/erp/precios/PreciosProducto.tsx
 * ---------------------------------------------------------------
 */
import { MARGEN_BAJO } from '@/lib/constants';
import { enPlural } from '@/lib/catalogo';
import { formatCurrency } from '@/lib/formatCurrency';
import type { PresentacionProducto } from '@/types/catalogo';
import type { Escala } from '@/types/precios';

export type EstadoMargen = 'pierde' | 'bajo' | 'bien';

export interface Margen {
  ganancia: number;
  // Sobre el precio de venta (lo que queda de cada quetzal vendido).
  porcentaje: number;
  estado: EstadoMargen;
}

// null si no hay precio o todavía no hay costo.
export function margenDe(precio: number | null, costo: number): Margen | null {
  if (precio === null || precio <= 0 || costo <= 0) return null;
  const ganancia = Math.round((precio - costo) * 100) / 100;
  const porcentaje = Math.round((ganancia / precio) * 1000) / 10;
  const estado: EstadoMargen = ganancia <= 0 ? 'pierde' : porcentaje < MARGEN_BAJO ? 'bajo' : 'bien';
  return { ganancia, porcentaje, estado };
}

// Precio por unidad base que paga quien lleva `cantidad` sueltas (con la
// mejor escala que le toca).
function precioSueltas(escalasBase: Escala[], cantidad: number): number | null {
  const aplican = escalasBase.filter((e) => e.minimo <= cantidad);
  return aplican.length ? Math.min(...aplican.map((e) => e.precio)) : null;
}

// Aviso para una presentación grande que cobra más que sus sueltas.
export function avisoSueltas(pres: PresentacionProducto, precio: number | undefined, base: PresentacionProducto | undefined,
  escalasBase: Escala[]): string | null {
  if (!base || pres.factor <= 1 || precio === undefined) return null;
  const suelta = precioSueltas(escalasBase, pres.factor);
  if (suelta === null) return null;
  const sueltas = Math.round(suelta * pres.factor * 100) / 100;
  if (sueltas >= precio) return null;
  return `${pres.factor} ${enPlural(pres.factor, base.nombre.toLowerCase())} sueltas salen a ${formatCurrency(sueltas)}: menor precio que la ${pres.nombre.toLowerCase()} (${formatCurrency(precio)}).`;
}
