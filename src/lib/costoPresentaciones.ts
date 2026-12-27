/**
 * costoPresentaciones.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Con el costo de una presentación, calcula el de las demás:
 *            caja de 12 a Q200.00 → unidad a Q16.6667, y al revés.
 *
 * POR QUÉ EXISTE: Se compra por caja y había que dividir a mano. Con 2
 *            decimales no cuadraba (16.67 × 12 = 200.04): la unidad lleva 4
 *            y la caja escrita se respeta tal cual (dueño, 27-dic-2026).
 *
 * DEPENDE DE: lib/formatCurrency.ts, lib/productoSchema.ts (tipo)
 * USADO EN:   hooks/useFormaProducto.ts
 * ---------------------------------------------------------------
 */
import { leerCosto } from './formatCurrency';
import type { FilaPresentacion } from './productoSchema';

const factorDe = (f: FilaPresentacion) => Number(f.factor.replace(/,/g, ''));

// La unidad con hasta 4 decimales; lo que trae varias, en centavos.
function textoCosto(costo: number, factor: number): string {
  const [entero = '0', decimales = ''] = costo.toFixed(factor > 1 ? 2 : 4).split('.');
  return `${entero}.${decimales.replace(/0+$/, '').padEnd(2, '0')}`;
}

// Manda el costo escrito por la persona; los demás salen de él.
export function repartirCosto(filas: FilaPresentacion[]): FilaPresentacion[] {
  const escrita = filas.find((f) => !f.costoCalculado && f.costo.trim() !== '');
  const costo = escrita ? leerCosto(escrita.costo) : null;
  const porUnidad = escrita && costo !== null && factorDe(escrita) > 0 ? costo / factorDe(escrita) : null;
  return filas.map((f) => {
    if (f === escrita) return f;
    const factor = factorDe(f);
    if (porUnidad === null || !(factor > 0)) return f.costoCalculado ? { ...f, costo: '', costoCalculado: false } : f;
    return { ...f, costo: textoCosto(porUnidad * factor, factor), costoCalculado: true };
  });
}

// Escribir en una fila la vuelve la que manda.
export function escribirCosto(filas: FilaPresentacion[], clave: string, costo: string): FilaPresentacion[] {
  return repartirCosto(filas.map((f) => (
    f.clave === clave ? { ...f, costo, costoCalculado: false } : { ...f, costo: '', costoCalculado: true })));
}
