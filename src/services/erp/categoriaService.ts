/**
 * categoriaService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Leer las categorías de la empresa, crear, renombrar o
 *            archivar una y asignarle categoría a un producto.
 *
 * POR QUÉ EXISTE: Única capa que habla con categories y las RPC de
 *            17_rpc_categorias.sql (dos niveles, sin repetir nombres).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts
 * USADO EN:   hooks/useCategorias.ts, hooks/useFichaProducto.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import type { CambioCategoria, Categoria } from '@/types/categorias';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

export async function listarCategorias(companyId: string): Promise<Categoria[]> {
  const { data, error } = await supabaseErp.from('categories').select('id, company_id, parent_id, name, archived')
    .eq('company_id', companyId).order('name');
  if (error) falla(error, 'No fue posible cargar las categorías.');
  return (data ?? []).map((c) => ({ id: c.id, nombre: c.name, padreId: c.parent_id, archivada: c.archived }));
}

export async function guardarCategoria(companyId: string, cambio: CambioCategoria): Promise<string> {
  const { data, error } = await supabaseErp.rpc('save_category', {
    p_company: companyId,
    p_payload: {
      id: cambio.id ?? null, name: cambio.nombre, parent_id: cambio.padreId ?? null, archived: cambio.archivada ?? false,
    },
  });
  if (error) falla(error, 'No fue posible guardar la categoría.');
  return data;
}

export async function asignarCategoria(companyId: string, productoId: string, categoriaId: string | null): Promise<void> {
  const { error } = await supabaseErp.rpc('set_product_category', {
    p_company: companyId, p_product: productoId, p_category: categoriaId,
  });
  if (error) falla(error, 'No fue posible cambiar la categoría.');
}
