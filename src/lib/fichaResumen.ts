/**
 * fichaResumen.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Las cuentas del panel de la ficha del producto: cuánto
 *            vale lo que hay, cuánto se ganaría al venderlo y el rango
 *            de fechas del período elegido para la ganancia generada.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) un panel sencillo con
 *            «cuánto tengo, mi costo, precio, ganancia esperada y la
 *            generada según el período». Funciones puras.
 *
 * DEPENDE DE: lib/dates.ts, lib/fichaCosto.ts
 * USADO EN:   components/erp/productos/ficha/EstadisticasFicha.tsx, ficha/ResumenFicha.tsx, hooks/useVentasProducto.ts
 * ---------------------------------------------------------------
 */
import { enDiasGT, hoyGT } from '@/lib/dates';
import { totalFicha } from '@/lib/fichaCosto';
import type { FichaProducto } from '@/types/precios';

export type PeriodoFicha = 'hoy' | 'semana' | 'mes' | 'anio' | 'fechas';

export const OPCIONES_PERIODO: { valor: PeriodoFicha; texto: string }[] = [
  { valor: 'hoy', texto: 'Hoy' },
  { valor: 'semana', texto: 'Últimos 7 días' },
  { valor: 'mes', texto: 'Este mes' },
  { valor: 'anio', texto: 'Este año' },
  { valor: 'fechas', texto: 'Elegir fechas' },
];

const DIAS_SEMANA = 6;

export interface Rango { desde: string; hasta: string }

// propio: las fechas que se escribieron con «Elegir fechas».
export function rangoFicha(p: PeriodoFicha, propio: Rango, ahora: Date = new Date()): Rango {
  const hoy = hoyGT(ahora);
  if (p === 'fechas') return propio.desde <= propio.hasta ? propio : { desde: propio.hasta, hasta: propio.desde };
  if (p === 'hoy') return { desde: hoy, hasta: hoy };
  if (p === 'semana') return { desde: enDiasGT(-DIAS_SEMANA, ahora), hasta: hoy };
  if (p === 'mes') return { desde: `${hoy.slice(0, 7)}-01`, hasta: hoy };
  return { desde: `${hoy.slice(0, 4)}-01-01`, hasta: hoy };
}

// Precio de una unidad base: la presentación más chica con precio, entre su factor.
export function precioPorUnidad(f: FichaProducto): number | null {
  const conPrecio = f.producto.presentaciones.filter((p) => p.precio !== null);
  const menor = [...conPrecio].sort((a, b) => a.factor - b.factor)[0];
  return menor && menor.precio !== null ? menor.precio / menor.factor : null;
}

export interface CuentasFicha {
  hay: number;
  valorCosto: number;
  valorVenta: number | null;
  // Lo que se ganaría vendiendo todo lo que hay a precio público por unidad.
  gananciaEsperada: number | null;
}

export function cuentasFicha(f: FichaProducto): CuentasFicha {
  const hay = totalFicha(f);
  const precio = precioPorUnidad(f);
  const valorCosto = hay * f.costo.promedio;
  const valorVenta = precio === null ? null : hay * precio;
  const gananciaEsperada = valorVenta === null || f.costo.promedio <= 0 ? null : valorVenta - valorCosto;
  return { hay, valorCosto, valorVenta, gananciaEsperada };
}

// Las variantes del producto: las ventas se guardan por variante.
export const variantesDe = (f: FichaProducto) => [...new Set([f.producto.variantId, ...f.producto.sabores.map((s) => s.id)])];
