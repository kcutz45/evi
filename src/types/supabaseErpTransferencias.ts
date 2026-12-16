/**
 * supabaseErpTransferencias.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Las RPC de la cola de transferencias
 *            (41_confirmacion_transferencias.sql): Args y Returns para
 *            `ErpDatabase`.
 *
 * POR QUÉ EXISTE: supabaseErpFunciones.ts está cerca del tope de 200
 *            líneas; cada grupo de RPC nuevo vive en su archivo.
 *
 * DEPENDE DE: types/supabaseErp.ts (Json)
 * USADO EN:   types/supabaseErpFunciones.ts
 * ---------------------------------------------------------------
 */
import type { Json } from './supabaseErp';

export type FuncionesTransferencias = {
  transfer_queue: { Args: { p_company: string }; Returns: Json };
  verify_transfer: {
    Args: { p_company: string; p_payment: string; p_result: string; p_note?: string };
    Returns: string;
  };
};
