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
import { etiquetaDeMes, hoyGT } from './dates';

export type FiltroCompras = 'todas' | 'debe' | 'vencidas' | 'pagadas';

export interface ResumenCompras {
  debe: number;
  nDebe: number;
  vencido: number;
  nVencidas: number;
  // A cuántos proveedores distintos se les debe.
  nProveedores: number;
  // Documentos pendientes: entregas sin compra + compras sin número.
  nPapeles: number;
}

export const saldoDe = (f: Factura) => Math.round((f.total - f.pagado) * 100) / 100;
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
    nProveedores: new Set(deben.map((f) => f.proveedorId)).size,
    nPapeles: sinRegistrar.length + facturas.filter((f) => f.sinNumero).length,
  };
}

export function filtrarCompras(facturas: Factura[], filtro: FiltroCompras): Factura[] {
  // Lo que se debe, lo que vence primero arriba.
  if (filtro === 'debe') return facturas.filter(debeDe).sort((a, b) => a.vence.localeCompare(b.vence));
  if (filtro === 'vencidas') return facturas.filter((f) => vencida(f)).sort((a, b) => a.vence.localeCompare(b.vence));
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

const MS_DIA = 86_400_000;
const diasHasta = (iso: string, hoy: string) => Math.round((Date.parse(iso) - Date.parse(hoy)) / MS_DIA);

// «Vence hoy», «Vence en 5 días», «Venció hace 2 días»; null si ya se pagó.
export function textoVence(f: Factura, hoy: string = hoyGT()): string | null {
  if (!debeDe(f)) return null;
  const d = diasHasta(f.vence, hoy);
  if (d === 0) return 'Vence hoy';
  if (d === 1) return 'Vence mañana';
  if (d > 1) return `Vence en ${d} días`;
  return d === -1 ? 'Venció ayer' : `Venció hace ${-d} días`;
}
