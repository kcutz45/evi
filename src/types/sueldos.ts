/**
 * sueldos.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Un empleado, sus días por pagar y sus pagos.
 *
 * POR QUÉ EXISTE: El dueño paga cada día (30-dic-2026; 69_sueldos.sql) y cada
 *            quien marca su entrada y su salida (70_entrada_salida.sql).
 *
 * USADO EN:   lib/sueldos.ts, services/erp/sueldoService.ts, components/erp/sueldos/*
 * ---------------------------------------------------------------
 */
import type { CuentaGasto } from './gastos';

export type FormaPago = 'hora' | 'dia' | 'quincena' | 'mes';
// 1 día completo, 0.5 medio día, 0 no vino.
export type ParteDia = '1' | '0.5' | '0';

export interface DiaPendiente { fecha: string; parte: ParteDia; monto: number; minutos: number | null }
export interface PeriodoPago { desde: string; hasta: string }

// Lo que solo recibe quien ve sueldos.
export interface SueldoEmpleado {
  monto: number;
  inicio: string;
  usuarioId: string | null;
  adelanto: number;
  dias: DiaPendiente[];
  // Quincena o mes que toca pagar; null si está al día.
  periodo: PeriodoPago | null;
}

export type Lugar = 'dentro' | 'fuera' | 'sin_ubicacion' | 'sin_lugar' | 'a_mano';

export interface Jornada {
  id: string;
  entrada: string;
  salida: string | null;
  minutos: number | null;
  lugarEntrada: Lugar;
  distanciaEntrada: number | null;
  lugarSalida: Lugar | null;
  distanciaSalida: number | null;
  sinSalida: boolean;
  quitada: boolean;
  revisiones: number;
  revisionesFuera: number;
  corrigio: string | null;
  motivo: string | null;
  original: { entrada: string; salida: string | null } | null;
}

export interface Empleado {
  id: string;
  nombre: string;
  puesto: string | null;
  forma: FormaPago;
  // La marca de la fecha que se está viendo.
  parte: ParteDia | null;
  diaPagado: boolean;
  // Quién puso la marca a mano; null si salió de su entrada y salida.
  marco: string | null;
  vinculado: boolean;
  // Es quien tiene la sesión: no corrige sus propias horas.
  propio: boolean;
  horasDia: number;
  jornadas: Jornada[];
  porRevisar: { fecha: string; minutos: number; sinSalida: boolean }[];
  sueldo: SueldoEmpleado | null;
}

export interface TableroSueldos { fecha: string; paga: boolean; empleados: Empleado[]; pagadoMes: number; cuentas: CuentaGasto[]; usuarios: { id: string; nombre: string }[]; lugar: number | null }

export interface FormaEmpleado { nombre: string; puesto: string; forma: FormaPago; monto: string; usuarioId: string; horasDia: string }

export interface FormaJornada { entrada: string; salida: string; motivo: string }

export interface FormaPagoSueldo {
  cuentaId: string;
  // La parte de hoy que se paga; null si hoy no va en este pago.
  hoy: '1' | '0.5' | null;
  // Días anteriores que no van en este pago.
  sinPagar: string[];
  extra: string;
  descuento: string;
  nota: string;
}

// Alguien contratado solo por un día, que no está en la lista de empleados.
export interface FormaApoyo { cuentaId: string; nombre: string; trabajo: string; monto: string }

export interface FormaAdelanto { cuentaId: string; monto: string; nota: string }

export interface PagoSueldo {
  id: string;
  numero: string;
  clase: 'pago' | 'adelanto';
  forma: FormaPago;
  fecha: string;
  desde: string;
  hasta: string;
  dias: number;
  minutos: number;
  base: number;
  extra: number;
  descuento: number;
  total: number;
  nota: string | null;
  cuenta: string | null;
  recibido: boolean;
  anulado: boolean;
  motivoAnulacion: string | null;
}
