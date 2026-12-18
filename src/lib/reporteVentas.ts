/**
 * reporteVentas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Forma del reporte de ventas (Zod) y las cuentas puras del
 *            período: de qué fecha a qué fecha va, cómo se llama, cómo
 *            moverse al anterior o al siguiente y la ganancia.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) ver «cuánto se vendió en
 *            el día, qué se está vendiendo, cómo viene el mes» aparte de
 *            lo del contador. El período es un día o un mes.
 *
 * DEPENDE DE: zod, date-fns, lib/dates.ts
 * USADO EN:   services/erp/reporteService.ts, hooks/useReporteVentas.ts,
 *             components/erp/reportes/ventas/*
 * ---------------------------------------------------------------
 */
import { addDays, endOfMonth, format, parseISO } from 'date-fns';
import { z } from 'zod';
import { etiquetaDeMes, fechaLarga, moverMes } from '@/lib/dates';

const monto = z.coerce.number();
const cuenta = z.coerce.number().int();

export const reporteVentasSchema = z.object({
  desde: z.string(),
  hasta: z.string(),
  total: monto,
  costo: monto,
  ventas: cuenta,
  anuladas: cuenta,
  por_dia: z.array(z.object({ fecha: z.string(), total: monto, ventas: cuenta })).nullable().transform((d) => d ?? []),
  por_hora: z.array(z.object({ hora: cuenta, total: monto })).nullable().transform((h) => h ?? []),
  productos: z.array(z.object({ producto: z.string(), unidad: z.string(), unidades: monto, total: monto, costo: monto })),
});

export type ReporteVentas = z.infer<typeof reporteVentasSchema>;
export type ProductoVendido = ReporteVentas['productos'][number];

export type ModoPeriodo = 'dia' | 'mes';
/** inicio: el día ('2026-12-17') o el primer día del mes ('2026-12-01'). */
export interface Periodo {
  modo: ModoPeriodo;
  inicio: string;
}

const iso = (d: Date) => format(d, 'yyyy-MM-dd');

export function periodoDeHoy(modo: ModoPeriodo, hoy: string): Periodo {
  return { modo, inicio: modo === 'dia' ? hoy : `${hoy.slice(0, 7)}-01` };
}

export function rangoDe(p: Periodo): { desde: string; hasta: string } {
  if (p.modo === 'dia') return { desde: p.inicio, hasta: p.inicio };
  return { desde: p.inicio, hasta: iso(endOfMonth(parseISO(p.inicio))) };
}

export function moverPeriodo(p: Periodo, pasos: number): Periodo {
  if (p.modo === 'dia') return { ...p, inicio: iso(addDays(parseISO(p.inicio), pasos)) };
  return { ...p, inicio: moverMes(p.inicio, pasos) };
}

export function etiquetaPeriodo(p: Periodo, hoy: string): string {
  if (p.modo === 'mes') return etiquetaDeMes(p.inicio);
  if (p.inicio === hoy) return `Hoy, ${fechaLarga(p.inicio).toLowerCase()}`;
  if (p.inicio === iso(addDays(parseISO(hoy), -1))) return `Ayer, ${fechaLarga(p.inicio).toLowerCase()}`;
  return fechaLarga(p.inicio);
}

/** No se avanza más allá de hoy (o del mes en curso): ahí no hay ventas. */
export function esPeriodoActual(p: Periodo, hoy: string): boolean {
  return p.inicio >= periodoDeHoy(p.modo, hoy).inicio;
}

/** Ganancia y margen (%) sobre lo vendido; margen null si no hubo ventas. */
export function ganancia(total: number, costo: number): { monto: number; margen: number | null } {
  const monto = Math.round((total - costo) * 100) / 100;
  return { monto, margen: total > 0 ? Math.round((monto / total) * 100) : null };
}

/** 0 → «12 a. m.», 13 → «1 p. m.» (como se dice la hora en Guatemala). */
export function horaTexto(h: number): string {
  const doce = h % 12 === 0 ? 12 : h % 12;
  return `${doce} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}
