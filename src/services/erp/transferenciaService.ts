/**
 * transferenciaService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Hablar con la base para la cola de transferencias y
 *            depósitos que entran: listarla y marcar cada una como
 *            «llegó» o «no llegó».
 *
 * POR QUÉ EXISTE: Única capa que llama a las RPC de
 *            41_confirmacion_transferencias.sql. Quién puede revisar lo
 *            decide la base (app.sees_cash); aquí solo se envía y se
 *            valida lo que vuelve.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/transferencias.ts,
 *             types/transferencias.ts
 * USADO EN:   hooks/useTransferencias.ts
 * ---------------------------------------------------------------
 */
import { codigoErp, mensajeErp } from '@/lib/erpErrores';
import { colaTransferenciasSchema, SIN_PERMISO_TRANSFERENCIAS } from '@/lib/transferencias';
import { supabaseErp } from '@/lib/supabaseErp';
import type { ResultadoRevision, TransferenciaEntrante } from '@/types/transferencias';

export async function listarTransferencias(companyId: string): Promise<TransferenciaEntrante[]> {
  const { data, error } = await supabaseErp.rpc('transfer_queue', { p_company: companyId });
  if (error) {
    if (codigoErp(error) === 'SIN_PERMISO') throw new Error(SIN_PERMISO_TRANSFERENCIAS, { cause: error });
    throw new Error(mensajeErp(error, 'No fue posible cargar las transferencias.'), { cause: error });
  }
  const r = colaTransferenciasSchema.safeParse(data);
  if (!r.success) throw new Error('Los datos llegaron incompletos. Vuelva a cargar.', { cause: r.error });
  return r.data;
}

// Marcar lo mismo otra vez no es error (la base devuelve el mismo estado).
export async function revisarTransferencia(companyId: string, pagoId: string, resultado: ResultadoRevision,
  nota: string | null): Promise<void> {
  const { error } = await supabaseErp.rpc('verify_transfer', {
    p_company: companyId, p_payment: pagoId, p_result: resultado, ...(nota ? { p_note: nota } : {}),
  });
  if (error) throw new Error(mensajeErp(error, 'No fue posible guardar la revisión.'), { cause: error });
}
