/**
 * barrasMes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Convierte las ventas por día del mes en rectángulos de un
 *            SVG (x, y, ancho, alto), con el día de hoy marcado.
 *
 * POR QUÉ EXISTE: «¿Cómo viene el mes?» se entiende de un vistazo con
 *            barras; los anchos dinámicos van en SVG porque `style` está
 *            prohibido (EVI_SPEC §2.2). La cuenta es pura y se prueba sola.
 *
 * DEPENDE DE: nada
 * USADO EN:   components/erp/panel/BarrasDelMes.tsx
 * ---------------------------------------------------------------
 */

/** Un mes tiene a lo sumo 31 días: cada día ocupa una franja de este ancho. */
export const DIAS_MAX_MES = 31;
export const ANCHO_DIA = 10;
export const HUECO_DIA = 2;
export const ALTO_BARRAS = 64;
/** Un día con ventas nunca queda invisible aunque sea pequeño al lado del mejor. */
const ALTO_MINIMO = 2;

export interface BarraDia {
  fecha: string;
  total: number;
  x: number;
  y: number;
  ancho: number;
  alto: number;
  esHoy: boolean;
}

export function barrasDelMes(dias: { fecha: string; total: number }[], hoy: string): BarraDia[] {
  const mayor = Math.max(0, ...dias.map((d) => d.total));
  return dias.map((d, i) => {
    const alto = mayor > 0 && d.total > 0 ? Math.max(ALTO_MINIMO, (d.total / mayor) * ALTO_BARRAS) : 0;
    return {
      fecha: d.fecha, total: d.total, esHoy: d.fecha === hoy,
      x: i * ANCHO_DIA, y: ALTO_BARRAS - alto, ancho: ANCHO_DIA - HUECO_DIA, alto,
    };
  });
}
