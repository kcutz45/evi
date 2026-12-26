/**
 * loteService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Completar el código y el vencimiento de un lote que entró
 *            como pendiente (PEND-…).
 *
 * POR QUÉ EXISTE: Única capa que llama a complete_lot
 *            (19_rpc_lotes_pendientes.sql). La lista de pendientes sale
 *            del inventario que ya se carga (lib/lotes.ts).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts
 * USADO EN:   app/(erp)/inventario/lotes-pendientes/page.tsx
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';

export async function completarLote(companyId: string, loteId: string, codigo: string, vence: string): Promise<void> {
  const { error } = await supabaseErp.rpc('complete_lot', { p_company: companyId, p_lot: loteId, p_code: codigo, p_expiry: vence });
  if (error) throw new Error(mensajeErp(error, 'No fue posible guardar el lote.'), { cause: error });
}
