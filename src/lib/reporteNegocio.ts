/**
 * reporteNegocio.ts
 *
 * PROPÓSITO:  Forma del reporte de negocio (Zod) y sus cuentas: rango elegido, cambio
 *             contra el período anterior, mapa de horarios, margen y dónde invertir.
 * POR QUÉ EXISTE: El dueño pidió reportes para decidir, sin repetir el Dashboard
 *             (26-dic-2026).
 * DEPENDE DE: zod, date-fns
 * USADO EN:   services/erp/reporteNegocioService.ts, components/erp/reportes/negocio/*
 */
import { addDays, format, parseISO } from 'date-fns';
import { z } from 'zod';

const monto = z.coerce.number();
const frecuente = z.object({ id: z.string(), nombre: z.string(), veces: monto, total: monto, primera: z.string(), ultima: z.string() });

export const reporteNegocioSchema = z.object({
  desde: z.string(), hasta: z.string(), dias: monto, total: monto, costo: monto, ventas: monto,
  antes: z.object({ total: monto, costo: monto, ventas: monto }),
  horarios: z.array(z.object({ dia: monto, hora: monto, total: monto, ventas: monto })),
  categorias: z.array(z.object({ categoria: z.string(), total: monto, costo: monto, ventas: monto })),
  productos: z.array(z.object({
    id: z.string(), producto: z.string(), categoria: z.string(), unidad: z.string(), unidades: monto, total: monto, costo: monto,
    ventas: monto, dias: monto, existencia: monto,
  })),
  sin_venta: z.array(z.object({ id: z.string(), producto: z.string(), unidad: z.string(), existencia: monto, valor: monto })),
  clientes: z.array(frecuente),
  proveedores: z.array(frecuente),
});

export type ReporteNegocio = z.infer<typeof reporteNegocioSchema>;
export type ProductoNegocio = ReporteNegocio['productos'][number];
export type Frecuente = ReporteNegocio['clientes'][number];
type Horario = ReporteNegocio['horarios'][number];

export const RANGOS = [{ dias: 7, texto: '7 días' }, { dias: 30, texto: '30 días' }, { dias: 90, texto: '3 meses' }, { dias: 365, texto: '1 año' }] as const;
export const RANGO_INICIAL = 30;
const CIEN = 100;

export function rangoHasta(hoy: string, dias: number): { desde: string; hasta: string } {
  return { desde: format(addDays(parseISO(hoy), 1 - dias), 'yyyy-MM-dd'), hasta: hoy };
}

// null: antes no hubo nada con qué comparar.
export const cambio = (ahora: number, antes: number) => (antes > 0 ? Math.round(((ahora - antes) / antes) * CIEN) : null);

// null: sin ventas o sin costo registrado no se conoce el margen.
export const margenDe = (p: { total: number; costo: number }) => (p.total > 0 && p.costo > 0 ? Math.round(((p.total - p.costo) / p.total) * CIEN) : null);

export interface MapaHorarios { horas: number[]; celdas: Map<string, Horario>; mayor: Horario | null }
export const claveHorario = (dia: number, hora: number) => `${dia}-${hora}`;

export function mapaHorarios(horarios: Horario[]): MapaHorarios {
  const usadas = horarios.map((h) => h.hora);
  const primera = Math.min(...usadas);
  const horas = horarios.length > 0 ? Array.from({ length: Math.max(...usadas) - primera + 1 }, (_, i) => primera + i) : [];
  const mayor = horarios.reduce<Horario | null>((m, h) => (m === null || h.total > m.total ? h : m), null);
  return { horas, celdas: new Map(horarios.map((h) => [claveHorario(h.dia, h.hora), h])), mayor };
}

const NIVELES = 4;
export const nivelDe = (total: number, mayor: number) => (total <= 0 || mayor <= 0 ? 0 : Math.max(1, Math.ceil((total / mayor) * NIVELES)));

export type OrdenProductos = 'vendido' | 'margen' | 'ganancia' | 'frecuencia';

export function ordenarProductos(lista: ProductoNegocio[], orden: OrdenProductos): ProductoNegocio[] {
  const valor: Record<OrdenProductos, (p: ProductoNegocio) => number> = {
    vendido: (p) => p.total,
    // Sin costo no se conoce lo que deja: va al final.
    margen: (p) => margenDe(p) ?? -Infinity,
    ganancia: (p) => (p.costo > 0 ? p.total - p.costo : -Infinity),
    frecuencia: (p) => p.ventas,
  };
  return [...lista].sort((a, b) => valor[orden](b) - valor[orden](a) || b.total - a.total);
}

export interface Inversion { p: ProductoNegocio; ganancia: number; diasDeExistencia: number }
const DIAS_COBERTURA = 15;
const MAXIMO_INVERSION = 6;

// Se vende, deja ganancia y la existencia no alcanza para dos semanas al ritmo del período.
export function dondeInvertir(r: ReporteNegocio): Inversion[] {
  return r.productos
    .filter((p) => p.costo > 0 && p.total > p.costo && p.unidades > 0)
    .map((p) => ({ p, ganancia: p.total - p.costo, diasDeExistencia: Math.floor(Math.max(0, p.existencia) / (p.unidades / r.dias)) }))
    .filter((x) => x.diasDeExistencia < DIAS_COBERTURA)
    .sort((a, b) => b.ganancia - a.ganancia)
    .slice(0, MAXIMO_INVERSION);
}

const MS_POR_DIA = 86_400_000;

// Con una sola compra todavía no hay frecuencia.
export function cadaCuantosDias(f: Frecuente): number | null {
  if (f.veces < 2) return null;
  const dias = Math.round((parseISO(f.ultima).getTime() - parseISO(f.primera).getTime()) / MS_POR_DIA);
  return dias > 0 ? Math.max(1, Math.round(dias / (f.veces - 1))) : null;
}
