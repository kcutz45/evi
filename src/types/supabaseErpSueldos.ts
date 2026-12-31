/**
 * supabaseErpSueldos.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Las funciones de sueldos de la base (69_sueldos.sql) y de la
 *            entrada y salida (70_entrada_salida.sql).
 *
 * POR QUÉ EXISTE: supabaseErpFunciones.ts está en su límite de líneas.
 *
 * USADO EN:   types/supabaseErpPorPagar.ts
 * ---------------------------------------------------------------
 */
import type { Json } from './supabaseErp';

export type FuncionesSueldos = {
  payroll_board: { Args: { p_company: string; p_date: string }; Returns: Json };
  employee_payments: { Args: { p_company: string; p_employee: string }; Returns: Json };
  save_employee: { Args: { p_company: string; p_payload: Json }; Returns: string };
  mark_employee_day: { Args: { p_company: string; p_employee: string; p_date: string; p_portion: number }; Returns: undefined };
  pay_employee: { Args: { p_company: string; p_key: string; p_payload: Json }; Returns: string };
  register_attendance: { Args: { p_company: string; p_payload: Json }; Returns: string };
  my_attendance: { Args: { p_company: string }; Returns: Json };
  confirm_payroll_receipt: { Args: { p_company: string; p_payment: string }; Returns: undefined };
  set_work_place: { Args: { p_company: string; p_payload: Json }; Returns: undefined };
  fix_shift: { Args: { p_company: string; p_payload: Json }; Returns: string };
  void_payroll_payment: { Args: { p_company: string; p_payment: string; p_reason: string }; Returns: undefined };
};
