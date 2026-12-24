/**
 * supabaseErpPanel.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Las RPC del Panel y del reporte de ventas (43, 44 y 46):
 *            Args y Returns para `ErpDatabase`.
 *
 * POR QUÉ EXISTE: supabaseErpFunciones.ts llegó al tope de 200 líneas;
 *            cada grupo de RPC nuevo vive en su archivo.
 *
 * DEPENDE DE: types/supabaseErp.ts (Json)
 * USADO EN:   types/supabaseErpFunciones.ts
 * ---------------------------------------------------------------
 */
import type { Json } from './supabaseErp';

export type FuncionesPanel = {
  // 43 y 46: Panel «Hoy» (ventas, tareas, dinero, recibido y preferencia).
  today_panel: { Args: { p_company: string }; Returns: Json };
  // 46: qué bloques ve cada persona y en qué orden.
  save_panel_preferences: { Args: { p_company: string; p_layout: Json }; Returns: undefined };
  // 44: reporte de ventas del período.
  sales_report: { Args: { p_company: string; p_desde: string; p_hasta: string }; Returns: Json };
};
