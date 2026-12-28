/**
 * supabaseErpPedidosCliente.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Las funciones de 58_pedidos_por_recaudar.sql.
 *
 * POR QUÉ EXISTE: supabaseErpFunciones.ts llegó a su tope de líneas.
 *
 * DEPENDE DE: types/supabaseErp.ts (Json)
 * USADO EN:   types/supabaseErpFunciones.ts
 * ---------------------------------------------------------------
 */
import type { Json } from './supabaseErp';

type ConClave = { Args: { p_company: string; p_key: string; p_payload: Json }; Returns: string };

export type FuncionesPedidosCliente = {
  collect_sale: ConClave;
  pending_collections: { Args: { p_company: string }; Returns: Json };
  create_sale_order: ConClave;
  add_sale_order_deposit: ConClave;
  deliver_sale_order: ConClave;
  update_sale_order: { Args: { p_company: string; p_order: string; p_delivery_date: string; p_note: string }; Returns: undefined };
  cancel_sale_order: { Args: { p_company: string; p_order: string; p_reason: string; p_refund?: Json }; Returns: undefined };
  sale_orders_list: { Args: { p_company: string; p_open: boolean }; Returns: Json };
};
