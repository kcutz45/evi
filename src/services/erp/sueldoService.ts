/**
 * sueldoService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Empleados, días trabajados, pagos y adelantos.
 *
 * POR QUÉ EXISTE: Única capa que habla con 69_sueldos.sql y con lo que
 *            70_entrada_salida.sql da al encargado.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/sueldos.ts, zod
 * USADO EN:   hooks/useSueldos.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { aPayloadAdelanto, aPayloadEmpleado, aPayloadPago } from '@/lib/sueldos';
import { supabaseErp } from '@/lib/supabaseErp';
import type { Ubicacion } from '@/types/jornada';
import type { Empleado, FormaAdelanto, FormaEmpleado, FormaJornada, FormaPagoSueldo, Jornada, PagoSueldo, ParteDia, TableroSueldos } from '@/types/sueldos';

const forma = z.enum(['hora', 'dia', 'quincena', 'mes']);
// La base responde 1.0, 0.5 o 0.0.
const parte = z.coerce.number().transform((n): ParteDia => (n === 1 ? '1' : n === 0.5 ? '0.5' : '0'));

const lugar = z.enum(['dentro', 'fuera', 'sin_ubicacion', 'sin_lugar', 'a_mano']);
const jornada = z.object({
  id: z.string(), entrada: z.string(), salida: z.string().nullable(), minutos: z.number().nullable(),
  lugar_entrada: lugar, distancia_entrada: z.number().nullable(), lugar_salida: lugar.nullable(), distancia_salida: z.number().nullable(),
  sin_salida: z.boolean(), quitada: z.boolean(), revisiones: z.number(), revisiones_fuera: z.number(),
  corrigio: z.string().nullable(), motivo: z.string().nullable(), original: z.object({ entrada: z.string(), salida: z.string().nullable() }).nullable(),
}).transform(({ lugar_entrada, distancia_entrada, lugar_salida, distancia_salida, sin_salida, revisiones_fuera, ...j }): Jornada => ({
  ...j, lugarEntrada: lugar_entrada, distanciaEntrada: distancia_entrada, lugarSalida: lugar_salida, distanciaSalida: distancia_salida,
  sinSalida: sin_salida, revisionesFuera: revisiones_fuera,
}));

const empleado = z.object({
  id: z.string(), nombre: z.string(), puesto: z.string().nullable(), forma, parte: parte.nullable(), dia_pagado: z.boolean(),
  monto: z.coerce.number().optional(), inicio: z.string().optional(), adelanto: z.coerce.number().optional(),
  dias: z.array(z.object({ fecha: z.string(), parte, monto: z.coerce.number(), minutos: z.number().nullable() })).optional(),
  periodo: z.object({ desde: z.string(), hasta: z.string() }).nullish(), usuario_id: z.string().nullish(),
  marco: z.string().nullable(), vinculado: z.boolean(), propio: z.boolean(), horas_dia: z.coerce.number(), jornadas: z.array(jornada),
  por_revisar: z.array(z.object({ fecha: z.string(), minutos: z.number(), sin_salida: z.boolean() })),
}).transform(({ dia_pagado, monto, inicio, adelanto, dias, periodo, usuario_id, horas_dia, por_revisar, ...e }): Empleado => ({
  ...e, diaPagado: dia_pagado, horasDia: horas_dia, porRevisar: por_revisar.map((d) => ({ fecha: d.fecha, minutos: d.minutos, sinSalida: d.sin_salida })),
  sueldo: monto === undefined ? null : { monto, inicio: inicio ?? '', usuarioId: usuario_id ?? null, adelanto: adelanto ?? 0, dias: dias ?? [], periodo: periodo ?? null },
}));

const tablero = z.object({
  paga: z.boolean(), empleados: z.array(empleado), pagado_mes: z.coerce.number().nullable(),
  cuentas: z.array(z.object({ id: z.string(), nombre: z.string(), tipo: z.string(), saldo: z.coerce.number().optional() })),
  usuarios: z.array(z.object({ id: z.string(), nombre: z.string() })), lugar: z.number().nullable(),
});

const pagos = z.array(z.object({
  id: z.string(), numero: z.string(), clase: z.enum(['pago', 'adelanto']), forma, fecha: z.string(), desde: z.string(), hasta: z.string(),
  dias: z.coerce.number(), minutos: z.number(), recibido: z.boolean(), base: z.coerce.number(), extra: z.coerce.number(), descuento: z.coerce.number(), total: z.coerce.number(),
  nota: z.string().nullable(), cuenta: z.string().nullable(), anulado: z.boolean(), motivo_anulacion: z.string().nullable(),
}).transform(({ motivo_anulacion, ...p }): PagoSueldo => ({ ...p, motivoAnulacion: motivo_anulacion })));

export async function cargarSueldos(companyId: string, fecha: string): Promise<TableroSueldos> {
  const { data, error } = await supabaseErp.rpc('payroll_board', { p_company: companyId, p_date: fecha });
  if (error) throw new Error(mensajeErp(error, 'No fue posible cargar los sueldos.'), { cause: error });
  const leido = tablero.safeParse(data);
  if (!leido.success) throw new Error('No fue posible cargar los sueldos.', { cause: leido.error });
  const { pagado_mes, ...t } = leido.data;
  return { ...t, fecha, pagadoMes: pagado_mes ?? 0 };
}

export async function cargarPagosEmpleado(companyId: string, empleadoId: string): Promise<PagoSueldo[]> {
  const { data, error } = await supabaseErp.rpc('employee_payments', { p_company: companyId, p_employee: empleadoId });
  if (error) throw new Error(mensajeErp(error, 'No fue posible cargar los pagos.'), { cause: error });
  const leido = pagos.safeParse(data);
  if (!leido.success) throw new Error('No fue posible cargar los pagos.', { cause: leido.error });
  return leido.data;
}

export async function marcarDia(companyId: string, empleadoId: string, fecha: string, valor: ParteDia): Promise<void> {
  const { error } = await supabaseErp.rpc('mark_employee_day', { p_company: companyId, p_employee: empleadoId, p_date: fecha, p_portion: Number(valor) });
  if (error) throw new Error(mensajeErp(error, 'No fue posible marcar el día.'), { cause: error });
}

async function pagarCon(companyId: string, clave: string, payload: ReturnType<typeof aPayloadPago> | ReturnType<typeof aPayloadAdelanto>): Promise<void> {
  const { error } = await supabaseErp.rpc('pay_employee', { p_company: companyId, p_key: clave, p_payload: payload });
  if (error) throw new Error(mensajeErp(error, 'No fue posible registrar el pago.'), { cause: error });
}
export const pagarSueldo = (companyId: string, clave: string, e: Empleado, f: FormaPagoSueldo, hoy: string) => pagarCon(companyId, clave, aPayloadPago(e, f, hoy));
export const darAdelanto = (companyId: string, clave: string, empleadoId: string, f: FormaAdelanto) => pagarCon(companyId, clave, aPayloadAdelanto(empleadoId, f));

export async function anularPagoSueldo(companyId: string, pagoId: string, motivo: string): Promise<void> {
  const { error } = await supabaseErp.rpc('void_payroll_payment', { p_company: companyId, p_payment: pagoId, p_reason: motivo });
  if (error) throw new Error(mensajeErp(error, 'No fue posible anular el pago.'), { cause: error });
}

async function guardarCon(companyId: string, payload: ReturnType<typeof aPayloadEmpleado> | { id: string; archived: true }): Promise<void> {
  const { error } = await supabaseErp.rpc('save_employee', { p_company: companyId, p_payload: payload });
  if (error) throw new Error(mensajeErp(error, 'No fue posible guardar el empleado.'), { cause: error });
}
export const guardarEmpleado = (companyId: string, f: FormaEmpleado, id?: string) => guardarCon(companyId, aPayloadEmpleado(f, id));
export const quitarEmpleado = (companyId: string, id: string) => guardarCon(companyId, { id, archived: true });

// Corrige una jornada, la quita o agrega una que no se marcó.
export async function corregirJornada(companyId: string, cual: { jornadaId: string } | { empleadoId: string; fecha: string }, f: FormaJornada, quitar: boolean): Promise<void> {
  const { error } = await supabaseErp.rpc('fix_shift', { p_company: companyId, p_payload: {
    ...('jornadaId' in cual ? { shift_id: cual.jornadaId } : { employee_id: cual.empleadoId, date: cual.fecha }),
    ...(quitar ? { removed: true } : { start: f.entrada, end: f.salida }), reason: f.motivo.trim() } });
  if (error) throw new Error(mensajeErp(error, 'No fue posible guardar las horas.'), { cause: error });
}

// Sin ubicación cambia solo los metros (71).
export async function fijarUbicacion(companyId: string, u: Ubicacion | null, radio: number): Promise<void> {
  const { error } = await supabaseErp.rpc('set_work_place', { p_company: companyId, p_payload: { ...(u && { lat: u.lat, lng: u.lng }), radius: radio } });
  if (error) throw new Error(mensajeErp(error, 'No fue posible guardar la ubicación.'), { cause: error });
}
