/**
 * historialCaja.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Funciones puras para filtrar y resumir el registro
 *            histórico de ventas y el historial de arqueos aprobados
 *            en /caja (períodos en hora de Guatemala, centavos enteros
 *            y desglose de conteos por denominación).
 *
 * POR QUÉ EXISTE: Permite probar sin React los filtros, cálculos en
 *            centavos y formato de arqueos/movimientos.
 *
 * DEPENDE DE: date-fns, lib/constants.ts, lib/conteoCaja.ts,
 *             lib/dates.ts, lib/formasPago.ts, types/historialCaja.ts
 * USADO EN:   components/erp/caja/turno/PanelVentasCaja.tsx,
 *             PanelArqueosCaja.tsx, HojaDetalleTurno.tsx
 * ---------------------------------------------------------------
 */
import { format, parseISO, subDays } from 'date-fns';
import { CENTAVOS, DENOMINACIONES_Q } from '@/lib/constants';
import { nombreDenominacion } from '@/lib/conteoCaja';
import { hoyGT } from '@/lib/dates';
import { nombreFormaPago } from '@/lib/formasPago';
import type { VentaTurno } from '@/lib/ventaSchemas';
import type { TurnoAprobado, VentaHistorial } from '@/types/historialCaja';
import type { TipoMovimientoCaja } from '@/types/ventas';

export type FiltroEstadoVenta = 'todas' | 'confirmada' | 'anulada';
export type FiltroPeriodoVenta = 'hoy' | '7d' | 'mes' | 'todas';
export type FiltroDiferenciaTurno = 'todos' | 'exactos' | 'con_diferencia';

export interface FilaConteoTurno {
  clave: string;
  etiqueta: string;
  piezas: number;
  subtotal: number;
}

const normal = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function fechaDesdePeriodo(periodo: FiltroPeriodoVenta, hoyIso = hoyGT()): string | null {
  if (periodo === 'todas') return null;
  if (periodo === 'hoy') return hoyIso;
  if (periodo === 'mes') return `${hoyIso.slice(0, 7)}-01`;
  return format(subDays(parseISO(hoyIso), 6), 'yyyy-MM-dd');
}

function coincideConsultaVenta(v: VentaHistorial, q: string): boolean {
  if (!q) return true;
  const formas = v.formas.map(nombreFormaPago).join(' ');
  const texto = normal(`${v.numero ?? ''} ${v.clienteNombre} ${v.clienteNit} ${formas}`);
  return texto.includes(q);
}

export function filtrarVentasHistorial(
  ventas: VentaHistorial[],
  filtros: { consulta: string; estado: FiltroEstadoVenta; periodo: FiltroPeriodoVenta },
  hoyIso = hoyGT(),
): VentaHistorial[] {
  const desde = fechaDesdePeriodo(filtros.periodo, hoyIso);
  const q = normal(filtros.consulta.trim());
  return ventas.filter((v) => {
    if (filtros.estado !== 'todas' && v.estado !== filtros.estado) return false;
    if (desde && v.fechaNegocio < desde) return false;
    return coincideConsultaVenta(v, q);
  });
}

export function resumenVentasHistorial(ventas: VentaHistorial[]): {
  confirmadas: number;
  anuladas: number;
  totalConfirmado: number;
} {
  let confirmadas = 0;
  let anuladas = 0;
  let totalC = 0;
  for (const v of ventas) {
    if (v.estado === 'anulada') { anuladas += 1; continue; }
    confirmadas += 1;
    totalC += Math.round(v.total * CENTAVOS);
  }
  return { confirmadas, anuladas, totalConfirmado: totalC / CENTAVOS };
}

export function filtrarTurnosAprobados(turnos: TurnoAprobado[], filtro: FiltroDiferenciaTurno): TurnoAprobado[] {
  if (filtro === 'todos') return turnos;
  return turnos.filter((t) => {
    const exacta = Math.round(t.diferencia * CENTAVOS) === 0;
    return filtro === 'exactos' ? exacta : !exacta;
  });
}

export function filasConteoTurno(denominaciones: Record<string, number>): FilaConteoTurno[] {
  const filas: FilaConteoTurno[] = [];
  for (const d of DENOMINACIONES_Q) {
    const piezas = Math.trunc(Number(denominaciones[d] ?? 0));
    if (!Number.isFinite(piezas) || piezas <= 0) continue;
    const centavos = Math.round(Number(d) * CENTAVOS) * piezas;
    filas.push({ clave: d, etiqueta: nombreDenominacion(d), piezas, subtotal: centavos / CENTAVOS });
  }
  return filas;
}

const NOMBRES_MOVIMIENTO: Record<TipoMovimientoCaja, string> = {
  entrada: 'Ingreso de efectivo',
  salida: 'Egreso de efectivo',
  retiro_boveda: 'Retiro a bóveda',
};

export const etiquetaMovimientoCaja = (tipo: TipoMovimientoCaja): string => NOMBRES_MOVIMIENTO[tipo];

export function aVentaTurno(v: VentaHistorial): VentaTurno {
  return {
    id: v.id,
    numero: v.numero,
    hora: v.hora,
    cliente: v.clienteNit && v.clienteNit.toUpperCase() !== 'CF' ? `${v.clienteNombre} · NIT ${v.clienteNit}` : v.clienteNombre,
    total: v.total,
    estado: v.estado,
    formas: v.formas,
  };
}
