/**
 * movimientosDinero.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los motivos de un movimiento de dinero (qué pasó), si entra
 *            o sale, para qué cuentas sirven, la validación de la hoja y
 *            el payload de register_money_movement.
 *
 * POR QUÉ EXISTE: Un saldo no se corrige "porque sí": cargos del banco,
 *            gastos, aportes, retiros, traslados… cada uno le dice al
 *            contador qué pasó. Aquí se prueba sin React.
 *
 * DEPENDE DE: lib/formatCurrency.ts, types/facturas.ts
 * USADO EN:   hooks/useCuentasDinero.ts, components/erp/caja/*
 * ---------------------------------------------------------------
 */
import { MONTO_MAXIMO_MOVIMIENTO } from '@/lib/constants';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import type { CuentaConSaldo, DatosMovimiento, MotivoMovimiento } from '@/types/facturas';
import type { Json } from '@/types/supabaseErp';

export type GrupoMotivo = 'sale' | 'entra' | 'otro';

interface InfoMotivo {
  nombre: string;
  ayuda: string;
  grupo: GrupoMotivo;
  soloBanco?: boolean;
  // Lo registra otra pantalla: no se elige a mano.
  automatico?: boolean;
}

export const MOTIVOS: Record<MotivoMovimiento, InfoMotivo> = {
  aporte_dueno: { nombre: 'Aporte del dueño', ayuda: 'Capital que ingresa al negocio', grupo: 'entra' },
  sobrante: { nombre: 'Sobrante de caja', ayuda: 'El conteo supera el saldo registrado', grupo: 'entra' },
  intereses: { nombre: 'Intereses bancarios', ayuda: 'Rendimiento acreditado por el banco', grupo: 'entra', soloBanco: true },
  cuadre_inicial: { nombre: 'Saldo inicial', ayuda: 'Saldo existente antes de utilizar EVI', grupo: 'entra' },
  devolucion_proveedor: { nombre: 'Devolución de proveedor', ayuda: 'Reintegro por mercadería no entregada', grupo: 'entra', automatico: true },
  gasto_operativo: { nombre: 'Gasto operativo', ayuda: 'Alquiler, servicios, transporte y otros', grupo: 'sale' },
  retiro_dueno: { nombre: 'Retiro del dueño', ayuda: 'Efectivo para uso personal', grupo: 'sale' },
  faltante: { nombre: 'Faltante de caja', ayuda: 'El conteo es menor al saldo registrado', grupo: 'sale' },
  cargo_banco: { nombre: 'Cargo bancario', ayuda: 'Comisiones, chequera y manejo de cuenta', grupo: 'sale', soloBanco: true },
  traslado: { nombre: 'Transferencia entre cuentas', ayuda: 'Depósito o reposición de caja', grupo: 'otro' },
};

export const TEXTO_GRUPO: Record<GrupoMotivo, string> = { entra: 'Ingreso', sale: 'Egreso', otro: 'Transferencia' };

// En qué se fue el gasto: se guarda al inicio de la nota, para el contador.
export const OTRO_GASTO = 'Otro gasto';
export const GASTOS = ['Alquiler', 'Energía eléctrica', 'Agua', 'Internet y telefonía', 'Transporte y combustible', 'Salarios', 'Mantenimiento', 'Limpieza', 'Papelería', OTRO_GASTO];

export const MOVIMIENTO_VACIO: DatosMovimiento = { motivo: null, monto: '', destinoId: '', gasto: '', nota: '' };

export function motivosPara(c: CuentaConSaldo): MotivoMovimiento[] {
  return (Object.keys(MOTIVOS) as MotivoMovimiento[]).filter((m) => !MOTIVOS[m].automatico && (!MOTIVOS[m].soloBanco || c.tipo === 'banco'));
}

// Cómo queda el saldo si se guarda (null = falta el monto).
export function saldoDespues(c: CuentaConSaldo, d: DatosMovimiento): number | null {
  const monto = leerMonto(d.monto);
  if (!d.motivo || monto === null) return null;
  if (d.motivo === 'cuadre_inicial') return monto;
  const signo = MOTIVOS[d.motivo].grupo === 'entra' ? 1 : -1;
  return Math.round((c.saldo + signo * monto) * 100) / 100;
}

// Lo que falta o está mal en el monto . null = se puede seguir.
export function faltaEnMovimiento(c: CuentaConSaldo, d: DatosMovimiento): string | null {
  if (!d.motivo) return 'Seleccione el concepto.';
  const monto = leerMonto(d.monto);
  if (monto === null) return 'Ingrese el monto, por ejemplo 1,500.00.';
  if (monto > MONTO_MAXIMO_MOVIMIENTO) return `El monto ${formatCurrency(monto)} supera el máximo permitido. Verifíquelo.`;
  if (d.motivo === 'cuadre_inicial') return monto === c.saldo ? `El saldo de ${c.nombre} ya es ${formatCurrency(monto)}.` : null;
  if (monto <= 0) return 'El monto debe ser mayor a cero.';
  const despues = saldoDespues(c, d);
  if (despues !== null && despues < 0) return `Saldo insuficiente en ${c.nombre}: ${formatCurrency(c.saldo)}.`;
  if (d.motivo === 'traslado' && !d.destinoId) return 'Seleccione la cuenta de destino.';
  if (d.motivo === 'gasto_operativo' && !d.gasto) return 'Seleccione el tipo de gasto.';
  if (d.motivo === 'gasto_operativo' && d.gasto === OTRO_GASTO && !d.nota.trim()) return 'Ingrese el detalle del gasto.';
  return null;
}

// «Energía eléctrica: recibo de noviembre». «Otro gasto» lleva solo su detalle.
function notaDe(d: DatosMovimiento): string | null {
  const nota = d.nota.trim();
  if (d.motivo !== 'gasto_operativo' || !d.gasto || d.gasto === OTRO_GASTO) return nota || null;
  return nota ? `${d.gasto}: ${nota}` : d.gasto;
}

export function aPayloadMovimiento(c: CuentaConSaldo, d: DatosMovimiento): Json {
  const monto = leerMonto(d.monto) ?? 0;
  const cuadre = d.motivo === 'cuadre_inicial';
  return {
    account_id: c.id,
    reason: d.motivo,
    amount: cuadre ? null : monto,
    real_balance: cuadre ? monto : null,
    to_account_id: d.motivo === 'traslado' ? d.destinoId : null,
    note: notaDe(d),
  };
}
