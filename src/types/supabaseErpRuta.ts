/**
 * supabaseErpRuta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Funciones de la compra en ruta (60_compra_en_ruta.sql): comprar
 *            hoy, revisar al llegar y el seguimiento de cada pedido; y las de lo que
 *            no llegó (61_faltantes_proveedor.sql).
 *
 * POR QUÉ EXISTE: types/supabaseErpFunciones.ts llegó al tope de líneas.
 *
 * DEPENDE DE: types/supabaseErp.ts (Json)
 * USADO EN:   types/supabaseErpFunciones.ts
 * ---------------------------------------------------------------
 */
import type { Json } from './supabaseErp';

export type FuncionesRuta = {
  confirm_route_purchase: { Args: { p_company: string; p_key: string; p_payload: Json }; Returns: string };
  review_purchase_order: { Args: { p_company: string; p_key: string; p_payload: Json }; Returns: string };
  settle_purchase_shortage: { Args: { p_company: string; p_key: string; p_payload: Json }; Returns: string };
  void_purchase_shortage: { Args: { p_company: string; p_shortage: string; p_reason: string }; Returns: string };
  apply_supplier_credit: { Args: { p_company: string; p_key: string; p_payload: Json }; Returns: string };
  supplier_shortages: { Args: { p_company: string }; Returns: Json };
  pending_credit_notes: { Args: { p_company: string }; Returns: Json };
  set_shortage_credit_note: { Args: { p_company: string; p_shortage: string; p_payload: Json }; Returns: string };
  quote_later: { Args: { p_company: string; p_supplier: string | null; p_items: Json }; Returns: undefined };
  quote_later_remove: { Args: { p_company: string; p_quote: string }; Returns: undefined };
  quote_later_list: { Args: { p_company: string }; Returns: Json };
  order_drafts: { Args: { p_company: string }; Returns: Json };
  save_order_draft: { Args: { p_company: string; p_payload: Json }; Returns: number };
  discard_order_draft: { Args: { p_company: string; p_draft: string }; Returns: undefined };
  send_purchase_order: { Args: { p_company: string; p_key: string; p_payload: Json }; Returns: string };
  order_agreements: { Args: { p_company: string }; Returns: Json };
  purchase_order_tracking: { Args: { p_company: string }; Returns: Json };
};
