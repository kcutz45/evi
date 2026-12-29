/**
 * notaCreditoService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las notas de crédito que los proveedores deben y el registro de su número.
 *
 * POR QUÉ EXISTE: Única capa que habla con 64_nota_credito_pendiente.sql. Sin él, la lista llega vacía y la app sigue igual.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, zod
 * USADO EN:   hooks/useFaltantes.ts, hooks/useNotificaciones.ts, hooks/useDetalleAviso.ts, components/erp/compras/faltantes/HojaNotaCredito.tsx
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import type { NotaPendiente } from '@/types/faltantes';

// PostgREST: la función no existe todavía en la base.
const SIN_FUNCION = 'PGRST202';

const filas = z.array(z.object({
  id: z.string(), proveedor_id: z.string(), proveedor: z.string(), pedido: z.string().nullable(), factura: z.string().nullable(),
  monto: z.coerce.number(), limite: z.string(), no_la_dara: z.boolean(),
}).transform((f): NotaPendiente => ({
  id: f.id, proveedorId: f.proveedor_id, proveedor: f.proveedor, pedido: f.pedido ?? '', factura: f.factura, monto: f.monto,
  limite: f.limite, noLaDara: f.no_la_dara,
})));

export async function listarNotasPendientes(companyId: string): Promise<NotaPendiente[]> {
  const { data, error } = await supabaseErp.rpc('pending_credit_notes', { p_company: companyId });
  if (error?.code === SIN_FUNCION) return [];
  if (error) throw new Error(mensajeErp(error, 'No fue posible cargar las notas de crédito pendientes.'), { cause: error });
  const leidas = filas.safeParse(data);
  if (!leidas.success) throw new Error('No fue posible cargar las notas de crédito pendientes.', { cause: leidas.error });
  return leidas.data;
}

// nota null: el proveedor no la entregará.
export async function guardarNota(companyId: string, faltanteId: string, nota: { serie: string; numero: string } | null): Promise<void> {
  const { error } = await supabaseErp.rpc('set_shortage_credit_note', {
    p_company: companyId, p_shortage: faltanteId, p_payload: nota ? { fel_series: nota.serie.trim(), fel_number: nota.numero.trim() } : { declined: true },
  });
  if (error) throw new Error(mensajeErp(error, 'No fue posible guardar la nota de crédito.'), { cause: error });
}
