/**
 * comprasRegistradas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuentas puras para la pantalla de Compras registradas: cuánto
 *            se debe, cuánto está vencido, qué papeles faltan y el filtro
 *            de la lista.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta; estas sumas y filtros se prueban
 *            sin React.
 *
 * DEPENDE DE: lib/dates.ts, types/facturas.ts, types/compras.ts
 * USADO EN:   components/erp/compras/ListaFacturas.tsx,
 *             components/erp/compras/registradas/*
 * ---------------------------------------------------------------
 */
import type { Recepcion } from '@/types/compras';
import type { Factura } from '@/types/facturas';
import { hoyGT } from './dates';

export type FiltroCompras = 'todas' | 'debe' | 'pagadas';

export interface ResumenCompras {
  debe: number;
  nDebe: number;
  vencido: number;
  nVencidas: number;
  // Papeles que faltan: entregas sin compra + compras sin número.
  nPapeles: number;
}

export const saldoDe = (f: Factura) => f.total - f.pagado;
export const debeDe = (f: Factura) => f.estadoPago !== 'pagada';
export const vencida = (f: Factura, hoy: string = hoyGT()) => debeDe(f) && f.vence < hoy;

export function resumenCompras(facturas: Factura[], sinRegistrar: Recepcion[]): ResumenCompras {
  const hoy = hoyGT();
  const deben = facturas.filter(debeDe);
  const vencidas = deben.filter((f) => vencida(f, hoy));
  const suma = (lista: Factura[]) => lista.reduce((t, f) => t + saldoDe(f), 0);
  return {
    debe: suma(deben),
    nDebe: deben.length,
    vencido: suma(vencidas),
    nVencidas: vencidas.length,
    nPapeles: sinRegistrar.length + facturas.filter((f) => f.sinNumero).length,
  };
}

export function filtrarCompras(facturas: Factura[], filtro: FiltroCompras): Factura[] {
  if (filtro === 'debe') return facturas.filter(debeDe);
  if (filtro === 'pagadas') return facturas.filter((f) => !debeDe(f));
  return facturas;
}

// '2026-12-02' → '02/12/2026' (sin pasar por Date: no se corre de día).
export const fechaCorta = (iso: string) => iso.split('-').reverse().join('/');
