/**
 * jornada.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que ve el empleado: su entrada, sus días y sus pagos.
 *
 * POR QUÉ EXISTE: Solo recibe lo suyo (supabase/erp/70_entrada_salida.sql).
 *
 * USADO EN:   services/erp/jornadaService.ts, components/erp/jornada/*
 * ---------------------------------------------------------------
 */
import type { FormaPago, Lugar, ParteDia } from './sueldos';

export interface Ubicacion { lat: number; lng: number; accuracy: number }
export type Marca = 'entrada' | 'salida' | 'revision';
export type { Lugar };

export interface MiDia { fecha: string; minutos: number; sinSalida: boolean; parte: ParteDia | null; monto: number | null; pagado: boolean }
export interface MiPago { id: string; numero: string; clase: 'pago' | 'adelanto'; total: number; fecha: string; recibido: boolean }

export interface MiJornada {
  empleado: { nombre: string; forma: FormaPago; monto: number; adelanto: number };
  entrada: string | null;
  dias: MiDia[];
  pagos: MiPago[];
}
