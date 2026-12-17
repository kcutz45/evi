/**
 * enCamino.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuentas puras de «En camino»: en qué etapa va cada pedido
 *            (como el seguimiento de una paquetería), cuántos días faltan
 *            o lleva de atraso, y en qué grupo de la lista cae.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) ver lo que viene hacia
 *            la bodega «como una paquetería». La lista sale de los pedidos
 *            abiertos que ya existen (30_pedidos.sql); no hay tabla nueva.
 *
 * DEPENDE DE: date-fns, lib/pedidos.ts, lib/calendarioPedidos.ts, types/pedidos.ts
 * USADO EN:   components/erp/compras/enCamino/*
 * ---------------------------------------------------------------
 */
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { sumarDias } from '@/lib/calendarioPedidos';
import { estaAbierto } from '@/lib/pedidos';
import type { Pedido } from '@/types/pedidos';

export const ETAPAS = ['Pedido realizado', 'En ruta', 'Entrega parcial', 'Recibida'] as const;
/** Una semana: lo que llega en los próximos 7 días va en «Esta semana». */
const DIAS_SEMANA = 7;

export type GrupoCamino = 'atrasados' | 'hoy' | 'semana' | 'despues';
export const TITULO_GRUPO: Record<GrupoCamino, string> = {
  atrasados: 'Atrasados', hoy: 'Llegan hoy', semana: 'Esta semana', despues: 'Más adelante',
};
const ORDEN: GrupoCamino[] = ['atrasados', 'hoy', 'semana', 'despues'];

/** 0 = Pedido hecho … 3 = Recibido. Un pedido abierto está en 1 o 2. */
export function etapaDe(p: Pedido): number {
  if (p.estado === 'recibida' || p.estado === 'cerrada') return 3;
  if (p.estado === 'recibida_parcial') return 2;
  return p.estado === 'confirmada' ? 1 : 0;
}

/** Días enteros entre dos fechas 'AAAA-MM-DD' (positivo si «hasta» es después). */
export function diasEntre(desde: string, hasta: string): number {
  return differenceInCalendarDays(parseISO(hasta), parseISO(desde));
}

export function grupoDe(p: Pedido, hoy: string): GrupoCamino {
  if (p.llega < hoy) return 'atrasados';
  if (p.llega === hoy) return 'hoy';
  return p.llega <= sumarDias(hoy, DIAS_SEMANA) ? 'semana' : 'despues';
}

/** «Llega hoy» · «Llega mañana» · «Faltan 4 días» · «Atrasado 2 días». */
export function cuandoLlega(p: Pedido, hoy: string): string {
  const d = diasEntre(hoy, p.llega);
  if (d === 0) return 'Llega hoy';
  if (d === 1) return 'Llega mañana';
  if (d > 1) return `Faltan ${d} días`;
  return `Atrasado ${-d} día${d === -1 ? '' : 's'}`;
}

/** Los pedidos abiertos por grupo, cada grupo del que llega antes al que llega después. */
export function agruparEnCamino(pedidos: Pedido[], hoy: string): { grupo: GrupoCamino; pedidos: Pedido[] }[] {
  const abiertos = pedidos.filter(estaAbierto).sort((a, b) => a.llega.localeCompare(b.llega));
  return ORDEN.map((grupo) => ({ grupo, pedidos: abiertos.filter((p) => grupoDe(p, hoy) === grupo) }))
    .filter((g) => g.pedidos.length > 0);
}
