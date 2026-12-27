/**
 * formatoDatosService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Leer y guardar cómo se escriben los nombres y el código interno
 *            de la empresa.
 *
 * POR QUÉ EXISTE: Única capa que habla con las RPC de 55_formato_datos.sql.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/formatoDatos.ts
 * USADO EN:   hooks/useFormatoDatos.ts, hooks/useVistaPreviaProducto.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { leerFormato, type CambioFormato, type FormatoDatos } from '@/lib/formatoDatos';
import { supabaseErp } from '@/lib/supabaseErp';

export async function cargarFormato(companyId: string): Promise<FormatoDatos> {
  const { data, error } = await supabaseErp.rpc('get_data_format', { p_company: companyId });
  if (error) throw new Error(mensajeErp(error, 'No fue posible cargar el formato de datos.'), { cause: error });
  const formato = leerFormato(data);
  if (!formato) throw new Error('No fue posible cargar el formato de datos.');
  return formato;
}

export async function previaDeNombres(companyId: string, textos: string[]): Promise<string[]> {
  const { data, error } = await supabaseErp.rpc('preview_data_format', { p_company: companyId, p_texts: textos });
  if (error) throw new Error(mensajeErp(error, 'No fue posible mostrar la vista previa.'), { cause: error });
  return data;
}

export async function guardarFormato(companyId: string, c: CambioFormato): Promise<void> {
  const { error } = await supabaseErp.rpc('save_data_format', {
    p_company: companyId, p_names: c.nombres, p_prefix: c.prefijo, p_digits: c.digitos, p_start: c.desde,
  });
  if (error) throw new Error(mensajeErp(error, 'No fue posible guardar el formato de datos.'), { cause: error });
}
