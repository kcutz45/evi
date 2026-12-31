/**
 * supabaseErpGastos.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Las funciones de gastos de la base (68_gastos.sql).
 *
 * POR QUÉ EXISTE: supabaseErpFunciones.ts está en su límite de líneas.
 *
 * USADO EN:   types/supabaseErpPorPagar.ts
 * ---------------------------------------------------------------
 */
import type { Json } from './supabaseErp';

export type FuncionesGastos = {
  expenses_month: { Args: { p_company: string; p_month: string }; Returns: Json };
  register_expense: { Args: { p_company: string; p_key: string; p_payload: Json }; Returns: string };
  void_expense: { Args: { p_company: string; p_expense: string; p_reason: string }; Returns: number };
  save_recurring_expense: { Args: { p_company: string; p_payload: Json }; Returns: string };
  recurring_expenses_due: { Args: { p_company: string; p_until: string }; Returns: { id: string; name: string; amount: number; next_due: string }[] };
};
