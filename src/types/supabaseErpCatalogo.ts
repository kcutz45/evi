/**
 * supabaseErpCatalogo.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Las RPC de presentaciones (51 y 52) y del formato de datos (55): Args y Returns para `ErpDatabase`.
 *
 * POR QUÉ EXISTE: supabaseErpFunciones.ts llegó al tope de 200 líneas.
 *
 * DEPENDE DE: types/supabaseErp.ts (Json)
 * USADO EN:   types/supabaseErpFunciones.ts
 * ---------------------------------------------------------------
 */
import type { Json } from './supabaseErp';

export type FuncionesCatalogo = {
  get_data_format: { Args: { p_company: string }; Returns: Json };
  preview_data_format: { Args: { p_company: string; p_texts: string[] }; Returns: string[] };
  save_data_format: { Args: { p_company: string; p_names: string; p_prefix: string; p_digits: number; p_start: number | null }; Returns: undefined };
  remove_presentation: { Args: { p_company: string; p_presentation: string }; Returns: undefined };
  // Agregar o corregir; devuelve el id vigente (cambia si cambió el contenido).
  save_presentation: { Args: { p_company: string; p_key: string; p_payload: Json }; Returns: string };
};
