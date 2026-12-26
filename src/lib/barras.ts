/**
 * barras.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Convierte una serie de totales (por día del mes o por hora
 *            del día) en rectángulos de un SVG: x, y, ancho y alto.
 *
 * POR QUÉ EXISTE: «¿Cómo viene el mes?» y «¿a qué hora se vende más?»
 *            se entienden de un vistazo con barras; los anchos dinámicos
 *            van en SVG porque `style` está prohibido (EVI_SPEC §2.2).
 *
 * DEPENDE DE: nada
 * USADO EN:   components/erp/GraficaBarras.tsx
 * ---------------------------------------------------------------
 */

/** Cada franja (un día, una hora) mide esto en el viewBox del SVG. */
export const ANCHO_FRANJA = 10;
export const HUECO_FRANJA = 2;
export const ALTO_BARRAS = 64;
/** Un mes tiene a lo sumo 31 días; un día, 24 horas. */
export const FRANJAS_MES = 31;
export const FRANJAS_DIA = 24;
/** Una franja con ventas nunca queda invisible aunque sea pequeña al lado de la mayor. */
const ALTO_MINIMO = 2;

export interface ValorBarra {
  clave: string;
  titulo: string;
  total: number;
  resaltada?: boolean;
}

export interface Barra extends ValorBarra {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

export function barrasEnFranjas(valores: ValorBarra[]): Barra[] {
  const mayor = Math.max(0, ...valores.map((v) => v.total));
  return valores.map((v, i) => {
    const alto = mayor > 0 && v.total > 0 ? Math.max(ALTO_MINIMO, (v.total / mayor) * ALTO_BARRAS) : 0;
    return { ...v, x: i * ANCHO_FRANJA, y: ALTO_BARRAS - alto, ancho: ANCHO_FRANJA - HUECO_FRANJA, alto };
  });
}

export function mayorBarra<T extends { total: number }>(valores: T[]): T | null {
  return valores.reduce<T | null>((m, v) => (v.total > (m?.total ?? 0) ? v : m), null);
}
