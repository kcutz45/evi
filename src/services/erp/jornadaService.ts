/**
 * jornadaService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La entrada, la salida y los pagos de quien tiene la sesión.
 *
 * POR QUÉ EXISTE: Única capa que habla con la parte del empleado de
 *            70_entrada_salida.sql. La base solo le entrega lo suyo.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, zod
 * USADO EN:   hooks/useMiJornada.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import type { Lugar, Marca, MiJornada, Ubicacion } from '@/types/jornada';
import type { ParteDia } from '@/types/sueldos';

const lugar = z.enum(['dentro', 'fuera', 'sin_ubicacion', 'sin_lugar', 'a_mano']);
const parte = z.coerce.number().transform((n): ParteDia => (n === 1 ? '1' : n === 0.5 ? '0.5' : '0'));

const vinculado = z.object({
  empleado: z.object({ nombre: z.string(), forma: z.enum(['hora', 'dia', 'quincena', 'mes']), monto: z.coerce.number(), adelanto: z.coerce.number() }),
  entrada: z.string().nullable(),
  dias: z.array(z.object({ fecha: z.string(), minutos: z.number(), sin_salida: z.boolean(), parte: parte.nullable(), monto: z.coerce.number().nullable(), pagado: z.boolean() })
    .transform(({ sin_salida, ...d }) => ({ ...d, sinSalida: sin_salida }))),
  pagos: z.array(z.object({ id: z.string(), numero: z.string(), clase: z.enum(['pago', 'adelanto']), total: z.coerce.number(), fecha: z.string(), recibido: z.boolean() })),
});
const respuesta = z.union([vinculado, z.object({ empleado: z.null() })]);

// null: el usuario no está vinculado a un empleado.
export async function cargarMiJornada(companyId: string): Promise<MiJornada | null> {
  const { data, error } = await supabaseErp.rpc('my_attendance', { p_company: companyId });
  if (error) throw new Error(mensajeErp(error, 'No fue posible cargar su jornada.'), { cause: error });
  const leido = respuesta.safeParse(data);
  if (!leido.success) throw new Error('No fue posible cargar su jornada.', { cause: leido.error });
  return 'entrada' in leido.data ? leido.data : null;
}

export async function marcar(companyId: string, tipo: Marca, u: Ubicacion | null): Promise<Lugar> {
  const { data, error } = await supabaseErp.rpc('register_attendance', { p_company: companyId, p_payload: { kind: tipo, ...(u ?? {}) } });
  if (error) throw new Error(mensajeErp(error, 'No fue posible marcar. Intente de nuevo.'), { cause: error });
  return lugar.catch('sin_lugar').parse(data);
}

export async function confirmarRecibido(companyId: string, pagoId: string): Promise<void> {
  const { error } = await supabaseErp.rpc('confirm_payroll_receipt', { p_company: companyId, p_payment: pagoId });
  if (error) throw new Error(mensajeErp(error, 'No fue posible confirmar el pago.'), { cause: error });
}
