/**
 * saborService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Agregar sabores (variantes) a un producto que ya existe y
 *            ponerle nombre al primero.
 *
 * POR QUÉ EXISTE: create_product crea un solo sabor. La base deja
 *            escribir product_variants directo a quien tiene
 *            catalogo.editar (12_seguridad.sql), así que no hace falta
 *            una RPC: si el SKU choca, la base lo rechaza.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/sabores.ts (tipo)
 * USADO EN:   hooks/useFichaProducto.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { skusNuevos, type CambioSabores } from '@/lib/sabores';
import { supabaseErp } from '@/lib/supabaseErp';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

// Primero el nombre del sabor principal; después los nuevos, todos de una vez.
export async function guardarSabores(companyId: string, productoId: string, cambio: CambioSabores): Promise<void> {
  if (cambio.renombrar) {
    const { error } = await supabaseErp.from('product_variants').update({ name: cambio.renombrar.nombre })
      .eq('id', cambio.renombrar.id).eq('company_id', companyId);
    if (error) falla(error, 'No pudimos ponerle nombre al primer sabor.');
  }
  if (cambio.nuevos.length === 0) return;
  // Todos los SKU del producto, también los archivados, para no repetir número.
  const ya = await supabaseErp.from('product_variants').select('sku').eq('company_id', companyId).eq('product_id', productoId);
  if (ya.error) falla(ya.error, 'No pudimos revisar los sabores que ya hay.');
  const skus = skusNuevos(cambio.baseSku, (ya.data ?? []).map((v) => v.sku), cambio.nuevos.length);
  const { error } = await supabaseErp.from('product_variants').insert(
    cambio.nuevos.map((nombre, i) => ({ company_id: companyId, product_id: productoId, sku: skus[i] ?? '', name: nombre })));
  if (error) falla(error, 'No pudimos agregar los sabores. Si un código (SKU) ya existe, avisá a soporte.');
}
