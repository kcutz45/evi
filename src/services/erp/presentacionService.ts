/**
 * presentacionService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Agregar, corregir y quitar presentaciones de un producto.
 *
 * POR QUÉ EXISTE: Única capa que llama a remove_presentation (51) y save_presentation (52).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/presentaciones.ts
 * USADO EN:   hooks/useFichaProducto.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import type { PresentacionAGuardar } from '@/lib/presentaciones';
import { supabaseErp } from '@/lib/supabaseErp';

// PostgREST: la función no existe en la base.
const SIN_FUNCION = 'PGRST202';

export async function quitarPresentacion(companyId: string, presentacionId: string): Promise<void> {
  const { error } = await supabaseErp.rpc('remove_presentation', { p_company: companyId, p_presentation: presentacionId });
  if (error?.code === SIN_FUNCION) throw new Error('Para eliminar presentaciones falta la actualización 51 de la base de datos.', { cause: error });
  if (error) throw new Error(mensajeErp(error, 'No fue posible eliminar la presentación.'), { cause: error });
}

// La clave la trae el formulario: un doble toque no agrega dos.
export async function guardarPresentacion(companyId: string, clave: string, productoId: string, p: PresentacionAGuardar): Promise<void> {
  const { error } = await supabaseErp.rpc('save_presentation', {
    p_company: companyId, p_key: clave,
    p_payload: { product_id: productoId, presentation_id: p.id, name: p.nombre, factor: p.contenido, price: p.precio },
  });
  if (error?.code === SIN_FUNCION) throw new Error('Para guardar presentaciones falta la actualización 52 de la base de datos.', { cause: error });
  if (error) throw new Error(mensajeErp(error, 'No fue posible guardar la presentación.'), { cause: error });
}
