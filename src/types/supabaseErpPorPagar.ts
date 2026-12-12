/**
 * supabaseErpPorPagar.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Las RPC de cuentas por pagar (39_cuentas_por_pagar.sql):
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

export type FuncionesPorPagar = {
  supplier_payables: { Args: { p_company: string }; Returns: Json };
  supplier_statement: { Args: { p_company: string; p_supplier: string }; Returns: Json };
  pay_supplier: { Args: { p_company: string; p_key: string; p_payload: Json }; Returns: string };
  request_supplier_payment_approval: {
    Args: { p_company: string; p_key: string; p_payload: Json; p_reason?: string };
    Returns: string | null;
  };
  void_supplier_payment: { Args: { p_company: string; p_payment: string; p_reason: string }; Returns: number };
};
