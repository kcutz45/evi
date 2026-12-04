/**
 * code128.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Convierte un código ("EV000001", "7401234567890") en las
 *            barras de Code 128 para dibujarlas en SVG.
 *
 * POR QUÉ EXISTE: §4.17 de docs/ERP_ESTUDIO.md: las etiquetas internas
 *            se imprimen en Code 128, que lee cualquier lector USB. Es
 *            una tabla fija y una suma; no vale una dependencia nueva.
 *            Solo dígitos en cantidad par → juego C (más corto); lo
 *            demás → juego B (ASCII visible, 32 a 126).
 *
 * USADO EN:   components/erp/etiquetas/CodigoBarras.tsx
 * ---------------------------------------------------------------
 */

// Anchos barra-espacio-barra-espacio-barra-espacio de los valores 0 a 106
// (103 = inicio A, 104 = inicio B, 105 = inicio C, 106 = fin).
const PATRONES = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
] as const;

const INICIO_B = 104;
const INICIO_C = 105;
const FIN = 106;

export function codificable(texto: string): boolean {
  return texto.length > 0 && /^[\x20-\x7e]+$/.test(texto);
}

function valores(texto: string): number[] {
  if (/^(\d\d)+$/.test(texto)) {
    const pares = texto.match(/\d\d/g) ?? [];
    return [INICIO_C, ...pares.map(Number)];
  }
  return [INICIO_B, ...Array.from(texto, (c) => c.charCodeAt(0) - 32)];
}

// Suma de verificación: inicio + cada valor por su posición, módulo 103.
function conVerificacion(v: number[]): number[] {
  const suma = v.reduce((total, valor, i) => total + valor * Math.max(i, 1), 0);
  return [...v, suma % 103, FIN];
}

export interface Barra {
  x: number;
  ancho: number;
}

// Barras en módulos (1 = la barra más delgada), sin la zona en blanco.
export function barrasCode128(texto: string): { barras: Barra[]; ancho: number } {
  if (!codificable(texto)) return { barras: [], ancho: 0 };
  const barras: Barra[] = [];
  let x = 0;
  conVerificacion(valores(texto)).forEach((valor) => {
    Array.from(PATRONES[valor] ?? '', (n, i) => {
      const ancho = Number(n);
      if (i % 2 === 0) barras.push({ x, ancho });
      x += ancho;
    });
  });
  return { barras, ancho: x };
}

// Para las pruebas: cada patrón mide 11 módulos (el de fin, 13).
export const PATRONES_CODE128 = PATRONES;
