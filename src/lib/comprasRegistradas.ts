/**
 * comprasRegistradas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuentas puras para el Historial de compras: lo comprado en el
 *            mes, qué papeles faltan y el filtro de la lista.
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
import { etiquetaDeMes, hoyGT, inicioDeMesGT, moverMes } from './dates';

export type FiltroCompras = 'todas' | 'credito' | 'pagadas';

export interface ResumenCompras {
  mes: number;
  nMes: number;
  // Compras que todavía tienen saldo: se pagan en «Créditos activos».
  nCredito: number;
  // Documentos pendientes: entregas sin compra + compras sin número.
  nPapeles: number;
}

export const debeDe = (f: Factura) => f.estadoPago !== 'pagada';

export function resumenCompras(facturas: Factura[], sinRegistrar: Recepcion[], mes: string = inicioDeMesGT()): ResumenCompras {
  const delMes = facturas.filter((f) => f.fecha >= mes && f.fecha < moverMes(mes, 1));
  return {
    mes: delMes.reduce((t, f) => t + f.total, 0),
    nMes: delMes.length,
    nCredito: facturas.filter(debeDe).length,
    nPapeles: sinRegistrar.length + facturas.filter((f) => f.sinNumero).length,
  };
}

export function filtrarCompras(facturas: Factura[], filtro: FiltroCompras): Factura[] {
  if (filtro === 'credito') return facturas.filter(debeDe);
  if (filtro === 'pagadas') return facturas.filter((f) => !debeDe(f));
  return facturas;
}

// '2026-12-02' → '02/12/2026' (sin pasar por Date: no se corre de día).
// Una hora completa (confirmed_at de una entrega) se pasa primero al día de Guatemala.
export const fechaCorta = (iso: string) => (iso.includes('T') ? hoyGT(new Date(iso)) : iso).split('-').reverse().join('/');

// Busca por proveedor o número del papel, sin importar mayúsculas ni tildes.
const plano = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function buscarCompras(facturas: Factura[], texto: string): Factura[] {
  const q = plano(texto.trim());
  if (!q) return facturas;
  return facturas.filter((f) => plano(`${f.proveedor} ${f.numero}`).includes(q));
}

// Agrupa por mes de la fecha del papel, en el orden en que vienen.
export function porMes(facturas: Factura[]): { mes: string; facturas: Factura[] }[] {
  const grupos = new Map<string, Factura[]>();
  for (const f of facturas) {
    const mes = etiquetaDeMes(`${f.fecha.slice(0, 7)}-01`);
    grupos.set(mes, [...(grupos.get(mes) ?? []), f]);
  }
  return [...grupos.entries()].map(([mes, lista]) => ({ mes, facturas: lista }));
}
