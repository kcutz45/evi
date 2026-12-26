/**
 * varianteService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Guardar una variante (sabor, color…) con sus códigos y su
 *            precio propio, y el costo estimado de un producto sin existencia.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) agregar las variantes
 *            una por una, cada una con sus códigos de barras y, si cuesta
 *            distinto, su propio precio; y poner un costo estimado al crear
 *            el producto. La base lo valida (45_variantes_y_costo_estimado.sql).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/variantes.ts (tipo)
 * USADO EN:   hooks/useFichaProducto.ts, hooks/useFormaProducto.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import type { VarianteAGuardar } from '@/lib/variantes';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

export async function guardarVariante(companyId: string, clave: string, v: VarianteAGuardar): Promise<string> {
  const { data, error } = await supabaseErp.rpc('save_variant', {
    p_company: companyId, p_key: clave,
    p_payload: {
      product_id: v.productoId, variant_id: v.varianteId, name: v.nombre, main_name: v.nombrePrincipal,
      items: v.items.map((i) => ({
        presentation_id: i.presentacionId, barcode: i.codigo,
        // Sin la llave el precio no se toca; con null se quita el precio propio.
        ...(i.precio === undefined ? {} : { price: i.precio }),
      })),
    },
  });
  if (error) falla(error, 'No fue posible guardar la variante.');
  return data;
}

export async function ponerCostoEstimado(companyId: string, productoId: string, costo: number): Promise<void> {
  const { error } = await supabaseErp.rpc('set_estimated_cost', { p_company: companyId, p_product: productoId, p_cost: costo });
  if (error) falla(error, 'No fue posible guardar el costo estimado.');
}
