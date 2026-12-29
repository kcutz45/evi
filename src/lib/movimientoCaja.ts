/**
 * movimientoCaja.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras para movimientos de gestión de efectivo del
 *            turno (ingreso, egreso, retiro a bóveda) y estado formal
 *            de diferencia al cerrar o cuadrar caja.
 *
 * POR QUÉ EXISTE: register_cash_movement exige tipo válido, monto > 0 y
 *            motivo no vacío. Validar aquí antes de llamar a Supabase da
 *            mensajes claros y formales, y permite probar sin React.
 *
 * DEPENDE DE: lib/formatCurrency.ts, types/ventas.ts
 * USADO EN:   components/erp/caja/turno/HojaMovimientoCaja.tsx,
 *             HojaCerrarCaja.tsx, TurnosPorCuadrar.tsx
 * ---------------------------------------------------------------
 */
import { AVISO_COMA, comaMalPuesta, formatCurrency, leerMonto } from '@/lib/formatCurrency';
import type { TipoMovimientoCaja } from '@/types/ventas';

export interface OpcionMovimientoCaja {
  id: TipoMovimientoCaja;
  nombre: string;
  ayuda: string;
  placeholderMotivo: string;
}

export const OPCIONES_MOVIMIENTO_CAJA: OpcionMovimientoCaja[] = [
  {
    id: 'retiro_boveda',
    nombre: 'Retiro a bóveda',
    ayuda: 'Traslado de efectivo de caja hacia bóveda o resguardo.',
    placeholderMotivo: 'Ej. Retiro parcial de efectivo a caja fuerte',
  },
  {
    id: 'salida',
    nombre: 'Egreso de efectivo',
    ayuda: 'Pago de gastos menores o desembolsos desde caja.',
    placeholderMotivo: 'Ej. Pago de transporte o insumos menores',
  },
  {
    id: 'entrada',
    nombre: 'Ingreso de efectivo',
    ayuda: 'Ingreso adicional de efectivo o fondo de cambio en caja.',
    placeholderMotivo: 'Ej. Refuerzo de fondo de cambio en caja',
  },
];

export interface MovimientoCajaValido {
  kind: TipoMovimientoCaja;
  amount: number;
  reason: string;
}

export function validarMovimientoCaja(datos: {
  tipo: TipoMovimientoCaja;
  montoTexto: string;
  motivo: string;
}): { ok: true; datos: MovimientoCajaValido } | { ok: false; error: string } {
  if (comaMalPuesta(datos.montoTexto)) return { ok: false, error: AVISO_COMA };
  const amount = leerMonto(datos.montoTexto);
  if (amount === null || amount <= 0) return { ok: false, error: 'Ingrese un monto mayor a Q0.00.' };
  const reason = datos.motivo.trim();
  if (reason.length < 3) return { ok: false, error: 'Indique el motivo del movimiento (mínimo 3 caracteres).' };
  if (reason.length > 200) return { ok: false, error: 'El motivo no puede superar los 200 caracteres.' };
  return { ok: true, datos: { kind: datos.tipo, amount, reason } };
}

export interface EstadoDiferencia {
  etiqueta: string;
  tono: 'mint' | 'gold';
  detalle: string;
}

export function estadoDiferenciaCaja(diferencia: number): EstadoDiferencia {
  const redondeada = Math.round(diferencia * 100) / 100;
  if (redondeada === 0) {
    return {
      etiqueta: 'Sin diferencia',
      tono: 'mint',
      detalle: 'El efectivo contado coincide exactamente con el saldo esperado en caja.',
    };
  }
  if (redondeada > 0) {
    return {
      etiqueta: `Sobrante de ${formatCurrency(redondeada)}`,
      tono: 'gold',
      detalle: 'El efectivo contado supera el esperado. Al aprobar la conciliación se registra en Diferencias de caja.',
    };
  }
  return {
    etiqueta: `Faltante de ${formatCurrency(Math.abs(redondeada))}`,
    tono: 'gold',
    detalle: 'El efectivo contado es menor al esperado. Al aprobar la conciliación se registra en Diferencias de caja.',
  };
}
