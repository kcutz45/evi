/**
 * porPagarTextos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Funciones puras para presentar cuentas por pagar en formato
 *            claro de Guatemala: fechas de vencimiento, NIT, etiquetas de
 *            documentos, nombres de formas de pago y tramos de antigüedad.
 *
 * POR QUÉ EXISTE: Separa el formateo y las cuentas de UI de los
 *            componentes de /compras/por-pagar sin tocar lib/porPagar.ts,
 *            siguiendo la regla de capas de AGENTS.md.
 *
 * DEPENDE DE: date-fns, lib/dates.ts, lib/constants.ts, types/porPagar.ts
 * USADO EN:   components/erp/compras/porPagar/*
 * ---------------------------------------------------------------
 */
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { ANCHO_BARRA_PORCENTAJE, CENTAVOS } from './constants';
import { fechaCorta } from './dates';
import type { DeudaProveedor } from '@/types/porPagar';

export function nitProveedor(nit: string): string {
  const limpio = nit.trim();
  if (!limpio) return 'Sin NIT';
  return limpio.toUpperCase() === 'CF' ? 'CF' : `NIT ${limpio}`;
}

export const textoDocumentos = (n: number): string => `${n} documento${n === 1 ? '' : 's'}`;

export function textoVence(vence: string | null, hoy: string): { texto: string; vencido: boolean } {
  if (!vence) return { texto: 'Sin vencimiento', vencido: false };
  const dias = differenceInCalendarDays(parseISO(vence), parseISO(hoy));
  if (dias < 0) return { texto: dias === -1 ? 'Venció ayer' : `Venció hace ${-dias} días`, vencido: true };
  if (dias === 0) return { texto: 'Vence hoy', vencido: false };
  if (dias === 1) return { texto: 'Vence mañana', vencido: false };
  return { texto: `Vence el ${fechaCorta(vence, hoy)}`, vencido: false };
}

export function etiquetaDocumento(d: { serie: string | null; numero: string | null }): string {
  const partes = [d.serie?.trim(), d.numero?.trim()].filter(Boolean);
  return partes.length > 0 ? partes.join('-') : 'Sin número';
}

const FORMAS_PROVEEDOR: Record<string, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  deposito: 'Depósito',
  cheque: 'Cheque',
};

export const nombreFormaPagoProveedor = (forma: string): string => FORMAS_PROVEEDOR[forma] ?? forma;

export type ClaveTramo = 'alDia' | 'd1a30' | 'd31a60' | 'mas60';

export interface TramoAntiguedad {
  clave: ClaveTramo;
  x: number;
  ancho: number;
  monto: number;
  etiqueta: string;
}

type CamposTramo = Pick<DeudaProveedor, 'alDia' | 'vencido1a30' | 'vencido31a60' | 'vencidoMasDe60'>;

const BASE_TRAMOS: { clave: ClaveTramo; campo: keyof CamposTramo; etiqueta: string }[] = [
  { clave: 'alDia', campo: 'alDia', etiqueta: 'Al día' },
  { clave: 'd1a30', campo: 'vencido1a30', etiqueta: '1–30 d' },
  { clave: 'd31a60', campo: 'vencido31a60', etiqueta: '31–60 d' },
  { clave: 'mas60', campo: 'vencidoMasDe60', etiqueta: '+60 d' },
];

// Reparte ANCHO_BARRA_PORCENTAJE entre los tramos con deuda; el último se lleva
// el resto para que la barra siempre llene exacto pese al redondeo.
export function tramosAntiguedad(d: CamposTramo): TramoAntiguedad[] {
  const positivos = BASE_TRAMOS.map((t) => ({ clave: t.clave, monto: d[t.campo], etiqueta: t.etiqueta })).filter((t) => t.monto > 0);
  const totalC = positivos.reduce((acc, t) => acc + Math.round(t.monto * CENTAVOS), 0);
  if (totalC <= 0) return [];
  let cursor = 0;
  return positivos.map((t, i) => {
    const proporcion = Math.round(t.monto * CENTAVOS) / totalC;
    const ancho = i === positivos.length - 1
      ? ANCHO_BARRA_PORCENTAJE - cursor
      : Math.round(proporcion * ANCHO_BARRA_PORCENTAJE * CENTAVOS) / CENTAVOS;
    const tramo: TramoAntiguedad = { clave: t.clave, x: cursor, ancho, monto: t.monto, etiqueta: t.etiqueta };
    cursor += ancho;
    return tramo;
  });
}
