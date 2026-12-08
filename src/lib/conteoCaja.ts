/**
 * conteoCaja.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuentas del conteo de billetes y monedas de la caja: el
 *            total, cómo se llama cada denominación y lo que se manda a
 *            la base (solo las que tienen piezas).
 *
 * POR QUÉ EXISTE: Abrir y cerrar caja cuentan igual. Se suma en
 *            centavos enteros para que 0.10 + 0.20 no dé 0.30000004.
 *
 * DEPENDE DE: lib/constants.ts, types/ventas.ts
 * USADO EN:   hooks/useConteo.ts, components/erp/caja/turno/*
 * ---------------------------------------------------------------
 */
import { DENOMINACIONES_Q, MAX_PIEZAS_CONTEO } from '@/lib/constants';
import type { Conteo, Denominacion } from '@/types/ventas';

const CENTAVOS_POR_QUETZAL = 100;

export const centavosDe = (d: Denominacion) => Math.round(Number(d) * CENTAVOS_POR_QUETZAL);

// En Guatemala Q1 circula casi siempre como moneda: billetes son de Q5 para arriba.
export const esBillete = (d: Denominacion) => Number(d) >= 5;

export const BILLETES = DENOMINACIONES_Q.filter(esBillete);
export const MONEDAS = DENOMINACIONES_Q.filter((d) => !esBillete(d));

// Q200 · Q1 · Q0.50 (en la tienda las monedas se nombran en quetzales, no en centavos).
export function nombreDenominacion(d: Denominacion): string {
  return Number(d) >= 1 ? `Q${Number(d)}` : `Q${d}`;
}

export function subtotalCentavos(conteo: Conteo, d: Denominacion): number {
  return (conteo[d] ?? 0) * centavosDe(d);
}

// En quetzales, para pintarlo.
export const subtotalConteo = (conteo: Conteo, d: Denominacion) => subtotalCentavos(conteo, d) / CENTAVOS_POR_QUETZAL;

export function totalConteo(conteo: Conteo): number {
  const centavos = DENOMINACIONES_Q.reduce((t, d) => t + subtotalCentavos(conteo, d), 0);
  return centavos / CENTAVOS_POR_QUETZAL;
}

export const piezasValidas = (n: number) => Math.min(MAX_PIEZAS_CONTEO, Math.max(0, Math.trunc(n) || 0));

// La base rechaza claves que no existen; las vacías no hace falta mandarlas.
export function conteoParaEnviar(conteo: Conteo): Conteo {
  return Object.fromEntries(DENOMINACIONES_Q.filter((d) => (conteo[d] ?? 0) > 0).map((d) => [d, conteo[d]]));
}
