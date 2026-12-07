/**
 * precios.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras de las escalas de precio: sacar las de una
 *            lista, validarlas como las valida 16_rpc_precios.sql y
 *            calcular cuánto ahorra el cliente al llevar más.
 *
 * POR QUÉ EXISTE: Las pantallas solo pintan (EVI_SPEC §2.1). Validar
 *            aquí evita viajes al servidor por errores de dedo; el
 *            servidor vuelve a validar igual.
 *
 * DEPENDE DE: lib/formatCurrency.ts, types/precios.ts
 * USADO EN:   hooks/useEditorEscalas.ts, components/erp/precios/*
 * ---------------------------------------------------------------
 */
import { AVISO_COMA, comaMalPuesta, leerMonto } from '@/lib/formatCurrency';
import type { Escala, FilaEscala, PrecioVigente } from '@/types/precios';

export function escalasDe(precios: PrecioVigente[], listaId: string, presentacionId: string): Escala[] {
  return precios
    .filter((p) => p.price_list_id === listaId && p.presentation_id === presentacionId && p.variant_id === null)
    .map((p) => ({ minimo: p.min_qty, precio: p.price }))
    .sort((a, b) => a.minimo - b.minimo);
}

function leerMinimo(texto: string): number | null {
  const limpio = texto.trim();
  if (!/^\d+(\.\d{1,3})?$/.test(limpio)) return null;
  const n = Number(limpio);
  return n > 0 ? n : null;
}

export type ErroresEscalas = Record<string, string>;

// Errores por fila (clave_minimo / clave_precio) y uno general.
export function erroresEscalas(filas: FilaEscala[], principal: boolean): ErroresEscalas {
  const errores: ErroresEscalas = {};
  const vistos = new Set<number>();
  filas.forEach((f) => {
    const minimo = leerMinimo(f.minimo);
    if (minimo === null) errores[`${f.clave}_minimo`] = 'Escribí una cantidad mayor que 0.';
    else if (vistos.has(minimo)) errores[`${f.clave}_minimo`] = 'Esa cantidad ya tiene precio.';
    else vistos.add(minimo);
    const precio = leerMonto(f.precio);
    if (comaMalPuesta(f.precio)) errores[`${f.clave}_precio`] = AVISO_COMA;
    else if (precio === null || precio <= 0) errores[`${f.clave}_precio`] = 'Escribí un precio mayor a Q0.00, ej. 12.50.';
  });
  if (principal && filas.length > 0 && !vistos.has(1)) {
    errores.general = 'La lista principal necesita el precio “desde 1”: es el que se cobra normalmente.';
  }
  return errores;
}

// Solo las filas completas: una a medio escribir no cuenta para avisos
// (al guardar ya se validó que todas estén completas).
export function aEscalas(filas: FilaEscala[]): Escala[] {
  return filas
    .map((f) => ({ minimo: leerMinimo(f.minimo), precio: leerMonto(f.precio) }))
    .filter((e): e is Escala => e.minimo !== null && e.precio !== null)
    .sort((a, b) => a.minimo - b.minimo);
}

// Cuánto menos paga por unidad respecto al precio "desde 1" (0-100).
export function ahorroPorcentaje(base: number | undefined, precio: number): number | null {
  if (base === undefined || base <= 0 || precio >= base) return null;
  return Math.round(((base - precio) / base) * 100);
}

// Una escala más grande que cobra igual o más que la anterior casi
// siempre es un error de dedo: se avisa, no se bloquea.
export function escalasSinRebaja(escalas: Escala[]): number[] {
  return escalas.filter((e, i) => i > 0 && e.precio >= (escalas[i - 1]?.precio ?? Infinity)).map((e) => e.minimo);
}
