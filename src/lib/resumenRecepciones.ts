/**
 * resumenRecepciones.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuentas puras para la pantalla de Compras: lo recibido este
 *            mes, las entregas que faltan registrar y el filtro de la lista.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta; estas sumas se prueban sin React.
 *
 * DEPENDE DE: lib/dates.ts, types/compras.ts
 * USADO EN:   components/erp/compras/ListaCompras.tsx,
 *             components/erp/compras/inicio/PanelCompras.tsx
 * ---------------------------------------------------------------
 */
import type { Recepcion } from '@/types/compras';
import { hoyGT, inicioDeMesGT } from './dates';

export type FiltroRecepciones = 'todas' | 'falta' | 'registradas';

export interface ResumenRecepciones {
  mes: number;
  nMes: number;
  falta: number;
  nFalta: number;
}

// La fecha viene como marca de tiempo: se pasa al día de Guatemala.
const diaGT = (r: Recepcion) => hoyGT(new Date(r.fecha));

export function resumenRecepciones(recepciones: Recepcion[]): ResumenRecepciones {
  const inicio = inicioDeMesGT();
  const delMes = recepciones.filter((r) => diaGT(r) >= inicio);
  const faltan = recepciones.filter((r) => !r.facturada);
  const suma = (lista: Recepcion[]) => lista.reduce((t, r) => t + r.valor, 0);
  return { mes: suma(delMes), nMes: delMes.length, falta: suma(faltan), nFalta: faltan.length };
}

export function filtrarRecepciones(recepciones: Recepcion[], filtro: FiltroRecepciones): Recepcion[] {
  if (filtro === 'falta') return recepciones.filter((r) => !r.facturada);
  if (filtro === 'registradas') return recepciones.filter((r) => r.facturada);
  return recepciones;
}
