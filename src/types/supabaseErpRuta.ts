/**
 * supabaseErpRuta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Funciones de la compra en ruta (60_compra_en_ruta.sql): comprar
 *            hoy, revisar al llegar y el seguimiento de cada pedido.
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
  purchase_order_tracking: { Args: { p_company: string }; Returns: Json };
};
