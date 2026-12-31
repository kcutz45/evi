/**
 * gastoService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los gastos del mes, registrarlos, anularlos y los gastos fijos.
 *
 * POR QUÉ EXISTE: Única capa que habla con 68_gastos.sql.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/gastos.ts, zod
 * USADO EN:   hooks/useGastos.ts, hooks/useNotificaciones.ts, hooks/useDetalleAviso.ts,
 *             services/erp/calendarioService.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { aPayloadFijo, aPayloadGasto } from '@/lib/gastos';
import { supabaseErp } from '@/lib/supabaseErp';
import type { FijoPorPagar, FormaFijo, FormaGasto, GastoFijo, MesDeGastos } from '@/types/gastos';

// PostgREST: la función no existe todavía en la base.
const SIN_FUNCION = 'PGRST202';
const tipo = z.enum(['fijo', 'variable', 'otro']);

const mes = z.object({
  administra: z.boolean(), ve_todo: z.boolean(), sueldos_ocultos: z.boolean().default(false),
  gastos: z.array(z.object({
    id: z.string(), numero: z.string().nullable(), descripcion: z.string(), monto: z.coerce.number(), fecha: z.string(), categoria: z.string(), tipo,
    cuenta: z.string().nullable(), comprobante: z.string().nullable(), registro: z.string(), anulado: z.boolean(), motivo_anulacion: z.string().nullable(),
  }).transform(({ motivo_anulacion, ...g }) => ({ ...g, motivoAnulacion: motivo_anulacion }))),
  sin_clasificar: z.array(z.object({ id: z.string(), descripcion: z.string(), monto: z.coerce.number(), fecha: z.string() })),
  fijos: z.array(z.object({
    id: z.string(), nombre: z.string(), monto: z.coerce.number(), cada: z.number(), vence: z.string(), categoria_id: z.string(), categoria: z.string(),
  }).transform(({ categoria_id, ...f }) => ({ ...f, categoriaId: categoria_id }))),
  categorias: z.array(z.object({ id: z.string(), nombre: z.string(), tipo })),
  cuentas: z.array(z.object({ id: z.string(), nombre: z.string(), tipo: z.string(), saldo: z.coerce.number().optional() })),
}).transform(({ ve_todo, sin_clasificar, sueldos_ocultos, ...m }): MesDeGastos => ({ ...m, veTodo: ve_todo, sinClasificar: sin_clasificar, sueldosOcultos: sueldos_ocultos }));

export async function cargarMesDeGastos(companyId: string, inicioDeMes: string): Promise<MesDeGastos> {
  const { data, error } = await supabaseErp.rpc('expenses_month', { p_company: companyId, p_month: inicioDeMes });
  if (error) throw new Error(mensajeErp(error, 'No fue posible cargar los gastos.'), { cause: error });
  const leido = mes.safeParse(data);
  if (!leido.success) throw new Error('No fue posible cargar los gastos.', { cause: leido.error });
  return leido.data;
}

export async function registrarGasto(companyId: string, clave: string, f: FormaGasto, fijo?: GastoFijo): Promise<string> {
  const { data, error } = await supabaseErp.rpc('register_expense', { p_company: companyId, p_key: clave, p_payload: aPayloadGasto(f, fijo) });
  if (error) throw new Error(mensajeErp(error, 'No fue posible registrar el gasto.'), { cause: error });
  return data;
}

export async function anularGasto(companyId: string, id: string, motivo: string): Promise<void> {
  const { error } = await supabaseErp.rpc('void_expense', { p_company: companyId, p_expense: id, p_reason: motivo });
  if (error) throw new Error(mensajeErp(error, 'No fue posible anular el gasto.'), { cause: error });
}

async function guardarFijoCon(companyId: string, payload: ReturnType<typeof aPayloadFijo> | { id: string; archived: true }): Promise<void> {
  const { error } = await supabaseErp.rpc('save_recurring_expense', { p_company: companyId, p_payload: payload });
  if (error) throw new Error(mensajeErp(error, 'No fue posible guardar el gasto fijo.'), { cause: error });
}
export const guardarFijo = (companyId: string, f: FormaFijo, id?: string) => guardarFijoCon(companyId, aPayloadFijo(f, id));
export const quitarFijo = (companyId: string, id: string) => guardarFijoCon(companyId, { id, archived: true });

// Los que vencen hasta esa fecha. A quien no los maneja, la base le responde vacío.
export async function listarFijosPorPagar(companyId: string, hasta: string): Promise<FijoPorPagar[]> {
  const { data, error } = await supabaseErp.rpc('recurring_expenses_due', { p_company: companyId, p_until: hasta });
  if (error?.code === SIN_FUNCION) return [];
  if (error) throw new Error(mensajeErp(error, 'No fue posible cargar los gastos fijos.'), { cause: error });
  return (data ?? []).map((f) => ({ id: f.id, nombre: f.name, monto: Number(f.amount), vence: f.next_due }));
}
