/**
 * sueldos.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras de los sueldos: textos, cuánto se debe, la cuenta
 *            de un pago, qué falta en los formularios y lo que se envía.
 *
 * POR QUÉ EXISTE: Pedido del dueño (30-dic-2026). La base vuelve a calcular el
 *            monto y no paga si no coincide con el de la pantalla.
 *
 * DEPENDE DE: lib/formatCurrency.ts, lib/jornadas.ts, lib/porPagar.ts, lib/dates.ts, lib/constants.ts
 * USADO EN:   services/erp/sueldoService.ts, components/erp/sueldos/*
 * ---------------------------------------------------------------
 */
import type { FormaGasto } from '@/types/gastos';
import type { DiaPendiente, Empleado, FormaAdelanto, FormaApoyo, FormaEmpleado, FormaPago, FormaPagoSueldo, PagoSueldo, ParteDia, TableroSueldos } from '@/types/sueldos';
import { CENTAVOS } from './constants';
import { fechaCorta } from './dates';
import { formatCurrency, leerMonto } from './formatCurrency';
import { textoHoras } from './jornadas';
import { montoTexto } from './porPagar';

export const FORMAS_PAGO: { valor: FormaPago; texto: string }[] = [
  { valor: 'hora', texto: 'Por hora' }, { valor: 'dia', texto: 'Por día' }, { valor: 'quincena', texto: 'Por quincena' }, { valor: 'mes', texto: 'Por mes' },
];
export const textoForma = (f: FormaPago) => (FORMAS_PAGO.find((x) => x.valor === f)?.texto ?? '').toLowerCase();

export const PARTES_DIA: { valor: ParteDia; texto: string }[] = [
  { valor: '1', texto: 'Día completo' }, { valor: '0.5', texto: 'Medio día' }, { valor: '0', texto: 'No vino' },
];
// Hasta dónde atrás se puede marcar (la base usa el mismo límite).
export const DIAS_ATRAS_MARCAR = 60;

// Por hora y por día se paga lo trabajado; quincena y mes, un monto fijo.
export const pagaPorDias = (f: FormaPago) => f === 'hora' || f === 'dia';

const NOMBRE_MINIMO = 2;
const HORAS_DIA_MAXIMO = 16;
const aCentavos = (q: number) => Math.round(q * CENTAVOS);
const sumar = (montos: number[]) => montos.reduce((t, m) => t + aCentavos(m), 0) / CENTAVOS;
// En centavos: 125.55 × 0.5 en decimales redondearía distinto que la base.
const porParte = (monto: number, parte: ParteDia) => Math.round(aCentavos(monto) * Number(parte)) / CENTAVOS;

export const debeDias = (e: Empleado) => sumar((e.sueldo?.dias ?? []).map((d) => d.monto));

// Días sin pagar, o la quincena o el mes que toca.
export function pendienteDe(e: Empleado): number {
  if (!e.sueldo) return 0;
  if (pagaPorDias(e.forma)) return debeDias(e);
  return e.sueldo.periodo ? e.sueldo.monto : 0;
}

export const textoPeriodo = (p: { desde: string; hasta: string }, hoy: string) =>
  (p.desde === p.hasta ? fechaCorta(p.desde, hoy) : `${fechaCorta(p.desde, hoy)} al ${fechaCorta(p.hasta, hoy)}`);

export const textoDias = (dias: number) => (dias === 0.5 ? 'Medio día' : `${dias} ${dias === 1 ? 'día' : 'días'}`);

export function textoPendiente(e: Empleado, hoy: string): string | null {
  const monto = pendienteDe(e);
  if (!monto) return null;
  if (e.sueldo?.periodo) return `Pendiente ${formatCurrency(monto)} · ${textoPeriodo(e.sueldo.periodo, hoy)}`;
  if (e.forma === 'hora') return `Pendiente ${formatCurrency(monto)} · ${textoHoras((e.sueldo?.dias ?? []).reduce((t, d) => t + (d.minutos ?? 0), 0))}`;
  const dias = (e.sueldo?.dias ?? []).reduce((t, d) => t + Number(d.parte), 0);
  return `Pendiente ${formatCurrency(monto)} · ${textoDias(dias).toLowerCase()}`;
}

export function totalesSueldos(t: TableroSueldos) {
  return { pendiente: sumar(t.empleados.map(pendienteDe)), cuantos: t.empleados.filter((e) => pendienteDe(e) > 0).length };
}

// --- Pagar -----------------------------------------------------------------

// Por hora, lo de hoy ya salió de sus marcas: va en la lista como cualquier día.
export const diasAnteriores = (e: Empleado, hoy: string): DiaPendiente[] => (e.sueldo?.dias ?? []).filter((d) => e.forma === 'hora' || d.fecha !== hoy);

// Al abrir: hoy completo, o como ya se marcó. e.parte es la marca de hoy.
export function hoyInicial(e: Empleado): FormaPagoSueldo['hoy'] {
  if (e.forma !== 'dia' || e.diaPagado || e.parte === '0') return null;
  return e.parte ?? '1';
}

function montoDeHoy(e: Empleado, f: FormaPagoSueldo, hoy: string): number {
  if (!f.hoy || !e.sueldo) return 0;
  const marcado = e.sueldo.dias.find((d) => d.fecha === hoy && d.parte === f.hoy);
  return marcado?.monto ?? porParte(e.sueldo.monto, f.hoy);
}

export function cuentaDelPago(e: Empleado, f: FormaPagoSueldo, hoy: string) {
  const anteriores = diasAnteriores(e, hoy).filter((d) => !f.sinPagar.includes(d.fecha));
  const base = pagaPorDias(e.forma) ? sumar([montoDeHoy(e, f, hoy), ...anteriores.map((d) => d.monto)]) : pendienteDe(e);
  const extra = leerMonto(f.extra) ?? 0;
  const descuento = leerMonto(f.descuento) ?? 0;
  return { base, extra, descuento, total: sumar([base, extra, -descuento]), dias: [...anteriores.map((d) => d.fecha), ...(f.hoy ? [hoy] : [])] };
}

const malEscrito = (texto: string) => texto.trim() !== '' && leerMonto(texto) === null;

export function faltaEnPago(e: Empleado, f: FormaPagoSueldo, hoy: string): string | null {
  const c = cuentaDelPago(e, f, hoy);
  if (c.base <= 0) return 'Elija al menos un día.';
  if (malEscrito(f.extra) || malEscrito(f.descuento)) return 'Ingrese solo números en los montos.';
  if (c.descuento > (e.sueldo?.adelanto ?? 0)) return `El adelanto pendiente es de ${formatCurrency(e.sueldo?.adelanto ?? 0)}.`;
  if (c.total < 0) return 'El descuento supera lo que se paga.';
  return c.total > 0 && !f.cuentaId ? 'Seleccione la cuenta de origen.' : null;
}

export function aPayloadPago(e: Empleado, f: FormaPagoSueldo, hoy: string) {
  const c = cuentaDelPago(e, f, hoy);
  return {
    employee_id: e.id, kind: 'pago', money_account_id: f.cuentaId || null, base: montoTexto(c.base),
    ...(pagaPorDias(e.forma) ? { days: c.dias, today_portion: f.hoy } : { period_from: e.sueldo?.periodo?.desde ?? null }),
    ...(c.extra ? { extra: montoTexto(c.extra) } : {}), ...(c.descuento ? { discount: montoTexto(c.descuento) } : {}),
    ...(f.nota.trim() ? { note: f.nota.trim() } : {}),
  };
}

// --- Adelanto y empleado -----------------------------------------------------

export function faltaEnAdelanto(f: FormaAdelanto): string | null {
  if (!leerMonto(f.monto)) return 'Ingrese el monto (solo números).';
  return f.cuentaId ? null : 'Seleccione la cuenta de origen.';
}
export const aPayloadAdelanto = (empleadoId: string, f: FormaAdelanto) => ({
  employee_id: empleadoId, kind: 'adelanto', money_account_id: f.cuentaId, amount: montoTexto(leerMonto(f.monto) ?? 0),
  ...(f.nota.trim() ? { note: f.nota.trim() } : {}),
});

export function faltaEnApoyo(f: FormaApoyo): string | null {
  if (f.nombre.trim().length < NOMBRE_MINIMO) return 'Ingrese el nombre.';
  if (f.trabajo.trim().length < NOMBRE_MINIMO) return 'Ingrese qué trabajo hizo.';
  return faltaEnAdelanto({ ...f, nota: '' });
}
// Es un gasto variable aparte de los sueldos; Gastos guarda quién lo registró.
export const apoyoComoGasto = (f: FormaApoyo, hoy: string): FormaGasto => ({
  tipo: 'variable', categoriaId: '', categoriaNueva: 'Personal de apoyo', monto: f.monto, cuentaId: f.cuentaId,
  detalle: `${f.nombre.trim()} — ${f.trabajo.trim()}`, fecha: hoy, comprobante: '',
});

export function faltaEnEmpleado(f: FormaEmpleado): string | null {
  if (f.nombre.trim().length < NOMBRE_MINIMO) return 'Ingrese el nombre.';
  if (!leerMonto(f.monto)) return 'Ingrese cuánto gana (solo números).';
  const horas = Number(f.horasDia);
  return f.forma === 'dia' && !(horas >= 1 && horas <= HORAS_DIA_MAXIMO && Number.isInteger(horas * 2)) ? 'Ingrese las horas del día completo (de 1 a 16).' : null;
}
export const aPayloadEmpleado = (f: FormaEmpleado, id?: string) => ({
  ...(id ? { id } : {}), name: f.nombre.trim(), position: f.puesto.trim(), pay_type: f.forma, amount: montoTexto(leerMonto(f.monto) ?? 0),
  user_id: f.usuarioId, ...(f.forma === 'dia' ? { day_hours: String(Number(f.horasDia)) } : {}),
});

// --- Recibo --------------------------------------------------------------------

const textoTrabajado = (p: PagoSueldo) => (p.forma === 'hora' ? textoHoras(p.minutos) : textoDias(p.dias));

export const tituloPago = (p: PagoSueldo, hoy: string) => {
  if (p.clase === 'adelanto') return 'Adelanto';
  return pagaPorDias(p.forma) ? `${textoTrabajado(p)} · ${textoPeriodo(p, hoy)}` : textoPeriodo(p, hoy);
};

export function renglonesRecibo(p: PagoSueldo): { texto: string; monto: number; resta?: boolean }[] {
  if (p.clase === 'adelanto') return [{ texto: 'Adelanto de sueldo', monto: p.base }];
  return [
    { texto: pagaPorDias(p.forma) ? textoTrabajado(p) : `Sueldo ${textoForma(p.forma)}`, monto: p.base },
    ...(p.extra ? [{ texto: 'Extra', monto: p.extra }] : []),
    ...(p.descuento ? [{ texto: 'Adelanto descontado', monto: p.descuento, resta: true }] : []),
  ];
}
