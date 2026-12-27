/**
 * supabaseErpFiado.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Las RPC de clientes, fiado y autorizaciones
 *            (38_fiado_clientes.sql y 11: request/decide_approval):
 *            Args y Returns para `ErpDatabase`.
 *
 * POR QUÉ EXISTE: supabaseErpFunciones.ts está cerca del tope de 200
 *            líneas; cada grupo de RPC nuevo vive en su archivo.
 *
 * DEPENDE DE: types/supabaseErp.ts (Json)
 * USADO EN:   types/supabaseErpFunciones.ts
 * ---------------------------------------------------------------
 */
import type { Json } from './supabaseErp';

export type FuncionesFiado = {
  set_customer_credit: {
    Args: { p_company: string; p_customer: string; p_limit: number; p_days: number; p_blocked: boolean };
    Returns: undefined;
  };
  customer_accounts: { Args: { p_company: string; p_query?: string }; Returns: Json };
  customer_statement: { Args: { p_company: string; p_customer: string }; Returns: Json };
  register_customer_payment: { Args: { p_company: string; p_key: string; p_payload: Json }; Returns: string };
  save_customer: { Args: { p_company: string; p_customer: string | null; p_payload: Json }; Returns: string };
  // 54_precio_por_cliente.sql: los productos del ticket con los precios de otra lista.
  pos_products: { Args: { p_company: string; p_products: string[]; p_price_list?: string }; Returns: Json };
  list_approvals: { Args: { p_company: string }; Returns: Json };
  // 11_rpc_compras_inventario.sql
  request_approval: {
    Args: {
      p_company: string; p_kind: string; p_document_type: string; p_document_id: string; p_payload: Json;
      p_amount?: number; p_percent?: number; p_reason?: string;
    };
    Returns: string;
  };
  decide_approval: { Args: { p_id: string; p_approve: boolean; p_note?: string }; Returns: undefined };
};
