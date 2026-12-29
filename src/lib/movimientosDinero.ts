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
  // La nota es obligatoria: sin ella el contador no sabe en qué se fue.
  pideNota?: boolean;
  // Lo registra otra pantalla: no se elige a mano.
  automatico?: boolean;
}

export const MOTIVOS: Record<MotivoMovimiento, InfoMotivo> = {
  cargo_banco: { nombre: 'Cargos del banco', ayuda: 'Manejo de cuenta, chequera, comisiones', grupo: 'sale', soloBanco: true },
  gasto_operativo: { nombre: 'Gasto del negocio', ayuda: 'Luz, agua, transporte, limpieza…', grupo: 'sale', pideNota: true },
  retiro_dueno: { nombre: 'Retiro del dueño', ayuda: 'El dueño sacó dinero para él', grupo: 'sale' },
  faltante: { nombre: 'Faltante', ayuda: 'Falta dinero y no se sabe por qué', grupo: 'sale' },
  aporte_dueno: { nombre: 'Aporte del dueño', ayuda: 'El dueño metió dinero al negocio', grupo: 'entra' },
  intereses: { nombre: 'Intereses del banco', ayuda: 'Lo que pagó el banco', grupo: 'entra', soloBanco: true },
  sobrante: { nombre: 'Sobrante', ayuda: 'Hay más dinero del que dice EVI', grupo: 'entra' },
  devolucion_proveedor: { nombre: 'Devolución de proveedor', ayuda: 'Regresó el dinero de lo que no entregó', grupo: 'entra', automatico: true },
  traslado: { nombre: 'Pasar a otra cuenta', ayuda: 'Reposición de caja, depositar el efectivo al banco', grupo: 'otro' },
  cuadre_inicial: { nombre: 'Saldo al empezar', ayuda: 'Solo una vez: lo que había antes de usar EVI', grupo: 'otro' },
};

export const TEXTO_GRUPO: Record<GrupoMotivo, string> = { sale: 'Sale dinero', entra: 'Entra dinero', otro: 'Otro' };

export const MOVIMIENTO_VACIO: DatosMovimiento = { motivo: null, monto: '', destinoId: '', nota: '' };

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

// Lo que falta o está mal en el monto (paso «¿Cuánto?»). null = se puede seguir.
export function faltaEnMovimiento(c: CuentaConSaldo, d: DatosMovimiento): string | null {
  if (!d.motivo) return 'Seleccione qué pasó.';
  const monto = leerMonto(d.monto);
  if (monto === null) return 'Ingrese el monto, por ejemplo 1,500.00.';
  if (monto > MONTO_MAXIMO_MOVIMIENTO) return `${formatCurrency(monto)} parece demasiado. Revise que no sobre un cero.`;
  if (d.motivo === 'cuadre_inicial') return monto === c.saldo ? `Ya cuadra: ${c.nombre} tiene ${formatCurrency(monto)}.` : null;
  if (monto <= 0) return 'El monto tiene que ser mayor a cero.';
  const despues = saldoDespues(c, d);
  if (despues !== null && despues < 0) return `En ${c.nombre} hay ${formatCurrency(c.saldo)}: no pueden salir ${formatCurrency(monto)}.`;
  if (d.motivo === 'traslado' && !d.destinoId) return 'Seleccione a qué cuenta pasa el dinero.';
  if (MOTIVOS[d.motivo].pideNota && !d.nota.trim()) return 'Ingrese en qué fue el gasto (por ejemplo: recibo de luz).';
  return null;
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
    note: d.nota.trim() || null,
  };
}

// Una frase que dice qué va a pasar, para leerla antes de guardar.
export function explicacion(c: CuentaConSaldo, d: DatosMovimiento, destino?: CuentaConSaldo): string | null {
  const monto = leerMonto(d.monto);
  if (!d.motivo || monto === null) return null;
  const q = formatCurrency(monto);
  const motivo = MOTIVOS[d.motivo].nombre.toLowerCase();
  if (d.motivo === 'cuadre_inicial') {
    return `${c.nombre} queda en ${q}. La diferencia (${formatCurrency(Math.abs(monto - c.saldo))}) se anota como dinero que ya tenía el negocio al empezar.`;
  }
  if (d.motivo === 'traslado') {
    return `Pasan ${q} de ${c.nombre} a ${destino?.nombre ?? 'la otra cuenta'}. No es gasto: el dinero sigue siendo del negocio.`;
  }
  return MOTIVOS[d.motivo].grupo === 'entra' ? `Entran ${q} a ${c.nombre} por ${motivo}.` : `Salen ${q} de ${c.nombre} por ${motivo}.`;
}

// Lo que se lee al terminar: "Registraste Gasto del negocio (Recibo de luz) por Q3,000.00 en Cajón."
export function fraseListo(c: CuentaConSaldo, d: DatosMovimiento, destino?: CuentaConSaldo): string {
  const monto = formatCurrency(leerMonto(d.monto) ?? 0);
  if (!d.motivo) return 'Movimiento registrado.';
  if (d.motivo === 'cuadre_inicial') return `${c.nombre} quedó en ${monto}.`;
  if (d.motivo === 'traslado') return `Se trasladó ${monto} de ${c.nombre} a ${destino?.nombre ?? 'la otra cuenta'}.`;
  const que = d.nota.trim() ? `${MOTIVOS[d.motivo].nombre} (${d.nota.trim()})` : MOTIVOS[d.motivo].nombre;
  return `Se registró ${que.charAt(0).toLowerCase()}${que.slice(1)} por ${monto} ${MOTIVOS[d.motivo].grupo === 'entra' ? 'a' : 'en'} ${c.nombre}.`;
}
