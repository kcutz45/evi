/**
 * historialCaja.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos de filas de Supabase (cash_sessions, cash_counts,
 *            cash_movements) y tipos de dominio para el registro
 *            histórico de ventas y el historial de arqueos aprobados.
 *
 * POR QUÉ EXISTE: Separa las columnas crudas de 05_dinero.sql de los
 *            modelos en español que consumen hooks y vistas de /caja.
 *
 * DEPENDE DE: types/ventas.ts
 * USADO EN:   types/supabaseErp.ts, services/erp/historialCajaService.ts,
 *             lib/historialCaja.ts, components/erp/caja/turno/*
 * ---------------------------------------------------------------
 */
import type { FormaPago, TipoMovimientoCaja } from './ventas';

export type CashSessionRow = {
  id: string;
  company_id: string;
  register_id: string;
  status: 'abierta' | 'cerrada' | 'cuadrada';
  opened_at: string;
  opening_amount: number;
  closed_at: string | null;
  expected_amount: number | null;
  counted_amount: number | null;
  difference: number | null;
  reviewed_at: string | null;
};

export type CashCountRow = {
  id: string;
  session_id: string;
  kind: 'apertura' | 'parcial' | 'cierre';
  denominations: Record<string, number>;
  total: number;
  counted_at: string;
};

export type CashMovementRow = {
  id: string;
  company_id: string;
  session_id: string;
  kind: TipoMovimientoCaja;
  amount: number;
  reason: string;
  created_at: string;
};

export interface VentaHistorial {
  id: string;
  numero: string | null;
  estado: 'confirmada' | 'anulada';
  fechaNegocio: string;
  hora: string;
  clienteNombre: string;
  clienteNit: string;
  total: number;
  descuento: number;
  formas: FormaPago[];
  cashSessionId: string | null;
  motivoAnulacion: string | null;
}

export interface TurnoAprobado {
  id: string;
  abiertoEn: string;
  cerradoEn: string;
  revisadoEn: string;
  fondoInicial: number;
  esperado: number;
  contado: number;
  diferencia: number;
}

export interface ConteoTurnoDetalle {
  id: string;
  tipo: 'apertura' | 'parcial' | 'cierre';
  total: number;
  contadoEn: string;
  denominaciones: Record<string, number>;
}

export interface MovimientoTurnoDetalle {
  id: string;
  tipo: TipoMovimientoCaja;
  monto: number;
  motivo: string;
  creadoEn: string;
}

export interface DetalleTurnoHistorial {
  turno: TurnoAprobado;
  conteos: ConteoTurnoDetalle[];
  movimientos: MovimientoTurnoDetalle[];
  ventas: VentaHistorial[];
}
