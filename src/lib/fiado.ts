/**
 * fiado.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras de clientes y fiado: validar los datos de un
 *            cliente (con o sin NIT), un abono y el límite de crédito, y
 *            decir qué datos le faltan a un cliente.
 *
 * POR QUÉ EXISTE: Muchos clientes frecuentes se registran solo con el
 *            nombre y van dando sus datos de a poco (decidido con el
 *            dueño, 7-dic-2026). La pantalla avisa con palabras claras
 *            antes de llegar a la base, que vuelve a validar todo
 *            (38_fiado_clientes.sql).
 *
 * DEPENDE DE: date-fns, lib/constants.ts, lib/dates.ts, lib/formatCurrency.ts, lib/clientesVenta.ts,
 *             types/clientes.ts
 * USADO EN:   hooks/useClientes.ts, hooks/useCuentaCliente.ts, app/(erp)/caja/page.tsx,
 *             components/erp/clientes/*
 * ---------------------------------------------------------------
 */
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { limpiarNitCliente, NOMBRE_GENERICO, PATRON_NIT } from './clientesVenta';
import {
  CENTAVOS, COBRAN_ABONOS, MAX_DIAS_CREDITO, MAX_LARGO_DIRECCION_CLIENTE, MAX_LARGO_NOMBRE_CLIENTE, MAX_LARGO_TELEFONO_CLIENTE,
  MAX_LIMITE_CREDITO,
} from './constants';
import { hoyGT } from './dates';
import { escribirMonto, formatCurrency, leerMonto } from './formatCurrency';
import type { CreditoCliente, DatosCliente, FormaCliente, FormaPago, NuevoAbono } from '@/types/clientes';
import type { CuentaDinero } from '@/types/facturas';

type Resultado<T> = { ok: true; datos: T } | { ok: false; error: string };

export const FORMAS_PAGO: { valor: FormaPago; texto: string }[] = [
  { valor: 'efectivo', texto: 'Efectivo' },
  { valor: 'transferencia', texto: 'Transferencia' },
  { valor: 'deposito', texto: 'Depósito' },
  { valor: 'tarjeta', texto: 'Tarjeta' },
];

export const esSinNit = (nit: string): boolean => limpiarNitCliente(nit) === 'CF';

// «Le falta: NIT, teléfono»: para ir completando el registro de a poco.
export function datosQueFaltan(c: Pick<DatosCliente, 'nit' | 'telefono' | 'direccion'>): string[] {
  const faltan: string[] = [];
  if (esSinNit(c.nit)) faltan.push('NIT');
  if (!c.telefono) faltan.push('teléfono');
  if (!c.direccion) faltan.push('dirección');
  return faltan;
}

export const formaDesdeCliente = (c: DatosCliente | null): FormaCliente => ({
  nombre: c?.nombre ?? '',
  nit: c && !esSinNit(c.nit) ? c.nit : '',
  telefono: c?.telefono ?? '',
  direccion: c?.direccion ?? '',
});

// Solo el nombre es obligatorio; NIT vacío = CF (se lo pide después).
export function validarCliente(f: FormaCliente): Resultado<FormaCliente> {
  const nombre = f.nombre.trim();
  const nit = limpiarNitCliente(f.nit);
  if (!nombre) return { ok: false, error: 'Ingrese el nombre del cliente (como le dicen en la tienda está bien).' };
  if (nombre.length > MAX_LARGO_NOMBRE_CLIENTE) return { ok: false, error: 'Utilice un nombre más corto.' };
  if (nombre.toLowerCase() === NOMBRE_GENERICO) return { ok: false, error: 'Ese nombre es el de las ventas sin cliente. Utilice el nombre de la persona.' };
  if (!PATRON_NIT.test(nit)) return { ok: false, error: 'Revise el NIT: solo números y la K final, o déjelo vacío.' };
  if (f.telefono.trim().length > MAX_LARGO_TELEFONO_CLIENTE) return { ok: false, error: 'El teléfono es demasiado largo.' };
  if (f.direccion.trim().length > MAX_LARGO_DIRECCION_CLIENTE) return { ok: false, error: 'La dirección es demasiado larga.' };
  return { ok: true, datos: { nombre, nit: nit === 'CF' ? '' : nit, telefono: f.telefono.trim(), direccion: f.direccion.trim(), listaPrecio: f.listaPrecio } };
}

export interface FormaAbono {
  monto: string;
  forma: FormaPago;
  cuentaId: string;
  referencia: string;
}

export function validarAbono(clienteId: string, debe: number, f: FormaAbono): Resultado<NuevoAbono> {
  const monto = leerMonto(f.monto);
  if (monto === null || monto <= 0) return { ok: false, error: 'Ingrese cuánto abona.' };
  if (monto > debe) return { ok: false, error: `Lo más que puede abonar es ${formatCurrency(debe)}.` };
  const referencia = f.referencia.trim() || null;
  if (f.forma !== 'efectivo' && !f.cuentaId) return { ok: false, error: 'Seleccione a qué cuenta entró el dinero.' };
  if ((f.forma === 'transferencia' || f.forma === 'deposito') && !referencia) {
    return { ok: false, error: 'Ingrese el número de la boleta o de la transferencia.' };
  }
  return { ok: true, datos: { clienteId, monto, forma: f.forma, cuentaId: f.forma === 'efectivo' ? null : f.cuentaId, referencia } };
}

export interface FormaCredito {
  limite: string;
  dias: string;
  bloqueado: boolean;
}

export const formaDesdeCredito = (c: CreditoCliente): FormaCredito => ({
  limite: c.limite > 0 ? escribirMonto(c.limite.toFixed(2)) : '', dias: String(c.dias), bloqueado: c.bloqueado,
});

export function validarCredito(f: FormaCredito): Resultado<CreditoCliente> {
  const limite = f.limite.trim() ? leerMonto(f.limite) : 0;
  const dias = f.dias.trim() === '' ? NaN : Number(f.dias);
  if (limite === null || limite > MAX_LIMITE_CREDITO) return { ok: false, error: 'Revise el límite: un monto en quetzales.' };
  if (!Number.isInteger(dias) || dias < 0 || dias > MAX_DIAS_CREDITO) {
    return { ok: false, error: `Los días de plazo van de 0 a ${MAX_DIAS_CREDITO}.` };
  }
  return { ok: true, datos: { limite, dias, bloqueado: f.bloqueado } };
}

// Cómo se ve el crédito en la tarjeta: «Sin fiado», «Bloqueado» o «Límite Q500.00».
export function textoCredito(c: CreditoCliente): string {
  if (c.bloqueado) return 'Crédito bloqueado';
  if (c.limite <= 0) return 'Sin crédito';
  return `Límite ${formatCurrency(c.limite)}${c.dias > 0 ? ` · ${c.dias} días` : ''}`;
}

export const disponible = (c: CreditoCliente & { debe: number }): number =>
  c.bloqueado ? 0 : Math.max(0, c.limite - c.debe);

// '2026-12-07T15:20:00Z' o '2026-12-07' → '7 dic 2026'. Con hora, el día
// es el de Guatemala (no el del navegador).
export function fechaCuenta(iso: string): string {
  const dia = iso.length > 10 ? hoyGT(new Date(iso)) : iso;
  return format(parseISO(dia), 'd MMM yyyy', { locale: es });
}

// Suma de montos sin arrastrar decimales de punto flotante (0.7 + 0.1).
export const sumarMontos = (montos: number[]): number => Math.round(montos.reduce((s, m) => s + m, 0) * CENTAVOS) / CENTAVOS;

export const estaVencida = (vence: string | null, hoy: string = hoyGT()): boolean => vence !== null && vence < hoy;

// Quién ve «Cobrar abono» (cobro.registrar). Los permisos extra no llegan al
// navegador: quien lo tenga así entra por Clientes; la base valida igual.
export const cobraAbonos = (esDueno: boolean, roles: string[]): boolean =>
  esDueno || roles.some((r) => COBRAN_ABONOS.includes(r));

// El abono en efectivo entra a la caja abierta; transferencia, depósito o
// tarjeta van a un banco o terminal: el Cajón no se ofrece ahí.
export const cuentasParaAbono = (cuentas: CuentaDinero[]): CuentaDinero[] => cuentas.filter((c) => c.tipo !== 'efectivo');
