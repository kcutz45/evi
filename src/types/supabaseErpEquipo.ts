/**
 * supabaseErpEquipo.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Las RPC del equipo de una empresa (36_miembros.sql y
 *            37_personal_pin.sql): Args y Returns para `ErpDatabase`.
 *
 * POR QUÉ EXISTE: supabaseErpFunciones.ts llegó al tope de 200 líneas.
 *
 * DEPENDE DE: types/supabaseErp.ts (Json)
 * USADO EN:   types/supabaseErpFunciones.ts
 * ---------------------------------------------------------------
 */
import type { Json } from './supabaseErp';

export type FuncionesEquipo = {
  // 36 y 37: el Dueño maneja su equipo.
  list_company_members: { Args: { p_company: string }; Returns: Json };
  add_company_member: { Args: { p_company: string; p_email: string; p_role: string }; Returns: string };
  set_company_member_active: {
    Args: { p_company: string; p_user: string; p_role: string; p_active: boolean };
    Returns: undefined;
  };
  // 75: según su puesto, permitido o quitado.
  set_member_permission_mode: {
    Args: { p_company: string; p_user: string; p_permission: string; p_mode: 'rol' | 'permitido' | 'quitado' };
    Returns: undefined;
  };
  staff_check_create: { Args: { p_company: string; p_role: string }; Returns: undefined };
  staff_check_manage: { Args: { p_company: string; p_user: string }; Returns: undefined };
  // 47: todos los gerentes (dueño general) y qué dato falló al entrar.
  owner_managers: { Args: Record<string, never>; Returns: Json };
  login_account_status: { Args: { p_email: string }; Returns: string };
  // 48: el cliente crea su empresa, y avance de la guía de inicio.
  register_my_company: { Args: { p_name: string; p_business_line: string }; Returns: string };
  getting_started: { Args: { p_company: string }; Returns: Json };
  add_staff_member: { Args: { p_company: string; p_user: string; p_role: string }; Returns: undefined };
};
