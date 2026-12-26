/**
 * pagosVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lógica pura de cobro en /vender para Efectivo, Tarjeta,
 *            Transferencia y Pago Mixto (cálculo en centavos, vuelto
 *            exclusivo de efectivo y validación de cuentas bancarias).
 *
 * POR QUÉ EXISTE: confirm_sale exige que los pagos sumen exactamente el
 *            total (el vuelto nunca se guarda como pago) y que tarjeta o
 *            transferencia siempre caigan a una cuenta bancaria, nunca
 *            al cajón. Centralizar esto permite probarlo sin React.
 *
 * DEPENDE DE: lib/constants.ts, lib/formatCurrency.ts, types/ventas.ts
 * USADO EN:   components/erp/vender/HojaCobro.tsx, CobroMixto.tsx
 * ---------------------------------------------------------------
 */
import { CENTAVOS } from '@/lib/constants';
import { AVISO_COMA, comaMalPuesta, formatCurrency, leerMonto } from '@/lib/formatCurrency';
import type { PagoVentaPayload } from '@/types/ventas';

export type MetodoCobro = 'efectivo' | 'tarjeta' | 'transferencia';
export type ModoCobro = MetodoCobro | 'mixto';

export interface LineaPagoMixto {
  id: number;
  metodo: MetodoCobro;
  monto: string;
  cuentaId: string;
  referencia: string;
}

export interface ResultadoEvaluacionCobro {
  ok: boolean;
  pagos: PagoVentaPayload[];
  vuelto: number | null;
  faltante: number;
  aviso: string | null;
}

const aCentavos = (n: number) => Math.round(n * CENTAVOS);
const deCentavos = (c: number) => Number((c / CENTAVOS).toFixed(2));

export function evaluarCobroSimple(
  modo: MetodoCobro,
  total: number,
  datos: { efectivoTexto: string; cuentaId: string; referencia: string; tieneBancos: boolean },
): ResultadoEvaluacionCobro {
  const totalC = aCentavos(total);
  if (modo === 'efectivo') {
    const vacio = datos.efectivoTexto.trim() === '';
    if (comaMalPuesta(datos.efectivoTexto)) return { ok: false, pagos: [], vuelto: null, faltante: total, aviso: AVISO_COMA };
    const recibido = vacio ? total : leerMonto(datos.efectivoTexto);
    if (recibido === null) return { ok: false, pagos: [], vuelto: null, faltante: total, aviso: 'Ingrese un monto válido.' };
    const recC = aCentavos(recibido);
    if (recC < totalC) return { ok: false, pagos: [], vuelto: null, faltante: deCentavos(totalC - recC), aviso: `Faltan ${formatCurrency(deCentavos(totalC - recC))}.` };
    return {
      ok: true,
      pagos: totalC > 0 ? [{ method: 'efectivo', amount: total }] : [],
      vuelto: deCentavos(recC - totalC),
      faltante: 0,
      aviso: null,
    };
  }
  if (!datos.tieneBancos) return { ok: false, pagos: [], vuelto: null, faltante: total, aviso: 'Agregue una cuenta de banco en Cuentas para cobrar así.' };
  if (!datos.cuentaId) return { ok: false, pagos: [], vuelto: null, faltante: total, aviso: 'Seleccione la cuenta de banco donde entra el dinero.' };
  const ref = datos.referencia.trim();
  const pago: PagoVentaPayload = { method: modo, amount: total, money_account_id: datos.cuentaId, ...(ref ? { reference: ref } : {}) };
  return { ok: true, pagos: totalC > 0 ? [pago] : [], vuelto: 0, faltante: 0, aviso: null };
}

function leerLineaMixta(l: LineaPagoMixto, tieneBancos: boolean): { ok: true; centavos: number } | { ok: false; aviso: string } {
  if (comaMalPuesta(l.monto)) return { ok: false, aviso: AVISO_COMA };
  const valor = leerMonto(l.monto);
  if (valor === null || valor <= 0) return { ok: false, aviso: 'Cada forma de pago debe tener un monto mayor a Q0.00.' };
  if (l.metodo !== 'efectivo') {
    if (!tieneBancos) return { ok: false, aviso: 'Agregue una cuenta de banco en Cuentas para usar tarjeta o transferencia.' };
    if (!l.cuentaId) return { ok: false, aviso: 'Seleccione la cuenta de banco en cada pago con tarjeta o transferencia.' };
  }
  return { ok: true, centavos: aCentavos(valor) };
}

export function evaluarCobroMixto(total: number, lineas: LineaPagoMixto[], tieneBancos: boolean): ResultadoEvaluacionCobro {
  const totalC = aCentavos(total);
  if (lineas.length < 2) return { ok: false, pagos: [], vuelto: null, faltante: total, aviso: 'Agregue al menos dos formas de pago.' };
  let bancoC = 0;
  let efectivoC = 0;
  const pagosBanco: PagoVentaPayload[] = [];
  for (const l of lineas) {
    const leido = leerLineaMixta(l, tieneBancos);
    if (!leido.ok) return { ok: false, pagos: [], vuelto: null, faltante: total, aviso: leido.aviso };
    if (l.metodo === 'efectivo') {
      efectivoC += leido.centavos;
    } else {
      bancoC += leido.centavos;
      const ref = l.referencia.trim();
      pagosBanco.push({ method: l.metodo, amount: deCentavos(leido.centavos), money_account_id: l.cuentaId, ...(ref ? { reference: ref } : {}) });
    }
  }
  if (bancoC > totalC) return { ok: false, pagos: [], vuelto: null, faltante: 0, aviso: 'Tarjeta y transferencia no pueden pasarse del total (solo el efectivo da vuelto).' };
  const sumaC = bancoC + efectivoC;
  if (sumaC < totalC) {
    const falta = deCentavos(totalC - sumaC);
    return { ok: false, pagos: [], vuelto: null, faltante: falta, aviso: `Faltan ${formatCurrency(falta)} para completar el total.` };
  }
  const efectivoRealC = totalC - bancoC;
  const vuelto = deCentavos(efectivoC - efectivoRealC);
  const pagos: PagoVentaPayload[] = [
    ...pagosBanco,
    ...(efectivoRealC > 0 ? [{ method: 'efectivo' as const, amount: deCentavos(efectivoRealC) }] : []),
  ];
  return { ok: true, pagos, vuelto, faltante: 0, aviso: null };
}

export function faltanteMixtoPara(total: number, lineas: LineaPagoMixto[], ignorarId: number): number {
  const totalC = aCentavos(total);
  let sumaC = 0;
  for (const l of lineas) {
    if (l.id === ignorarId || comaMalPuesta(l.monto)) continue;
    const v = leerMonto(l.monto);
    if (v !== null && v > 0) sumaC += aCentavos(v);
  }
  return Math.max(0, deCentavos(totalC - sumaC));
}
