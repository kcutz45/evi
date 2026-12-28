/**
 * productoService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Leer el catálogo de la empresa (productos con sus
 *            presentaciones, códigos y precio vigente), crear un
 *            producto completo y archivarlo.
 *
 * POR QUÉ EXISTE: Única capa que conoce products, presentations,
 *            barcodes, prices y la RPC create_product. RLS ya filtra
 *            por empresa; aquí se pide además por company_id para que
 *            el Dueño, que ve todas, no mezcle catálogos.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/armarProductos.ts
 * USADO EN:   hooks/useProductos.ts, hooks/useNuevoProducto.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { leerTodo } from '@/lib/leerTodo';
import { supabaseErp } from '@/lib/supabaseErp';
import type { NuevoProducto, Producto, UnitRow } from '@/types/catalogo';
import type { Json } from '@/types/supabaseErp';
import { armarProductos } from '@/lib/armarProductos';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

export async function listarProductos(companyId: string): Promise<Producto[]> {
  const [productos, variantes, presentaciones, codigos, precios, lista] = await Promise.all([
    leerTodo((a, b) => supabaseErp.from('products').select('*').eq('company_id', companyId).order('name').order('id').range(a, b)),
    leerTodo((a, b) => supabaseErp.from('product_variants').select('id, product_id, sku, name, min_stock, archived')
      .eq('company_id', companyId).order('created_at').order('id').range(a, b)),
    leerTodo((a, b) => supabaseErp.from('presentations').select('id, product_id, name, factor, sellable, valid_to')
      .eq('company_id', companyId).is('valid_to', null).order('factor').order('id').range(a, b)),
    leerTodo((a, b) => supabaseErp.from('barcodes').select('id, code, presentation_id, variant_id, is_internal, valid_to')
      .eq('company_id', companyId).is('valid_to', null).order('id').range(a, b)),
    leerTodo((a, b) => supabaseErp.from('prices').select('id, price_list_id, presentation_id, variant_id, min_qty, price, valid_to')
      .eq('company_id', companyId).is('valid_to', null).eq('min_qty', 1).order('id').range(a, b)),
    supabaseErp.from('price_lists').select('id').eq('company_id', companyId).eq('is_default', true).maybeSingle(),
  ]);
  const error = productos.error ?? variantes.error ?? presentaciones.error ?? codigos.error ?? precios.error ?? lista.error;
  if (error) falla(error, 'No fue posible cargar los productos.');
  return armarProductos({
    productos: productos.data ?? [],
    variantes: variantes.data ?? [],
    presentaciones: presentaciones.data ?? [],
    codigos: codigos.data ?? [],
    precios: precios.data ?? [],
    listaPrincipal: lista.data?.id ?? null,
  });
}

export async function listarUnidades(): Promise<UnitRow[]> {
  const { data, error } = await supabaseErp.from('units').select('*').order('name');
  if (error) falla(error, 'No fue posible cargar las unidades.');
  return data;
}

// Lo que espera 14_rpc_catalogo.sql (nombres en inglés, como la base).
function aPayload(p: NuevoProducto): Json {
  return {
    kind: p.tipo,
    name: p.nombre,
    brand: p.marca ?? null,
    category_id: p.categoriaId ?? null,
    base_unit: p.unidad,
    sku: p.sku ?? null,
    min_stock: p.minimo,
    controls_expiry: p.controlaVencimiento,
    pharma: p.farmacia
      ? {
          active_ingredient: p.farmacia.principioActivo ?? null,
          concentration: p.farmacia.concentracion ?? null,
          form: p.farmacia.forma ?? null,
          laboratory: p.farmacia.laboratorio ?? null,
          sanitary_registry: p.farmacia.registroSanitario ?? null,
          sale_condition: p.farmacia.receta ? 'receta' : 'libre',
        }
      : null,
    presentations: p.presentaciones.map((x) => ({
      name: x.nombre, factor: x.factor, barcode: x.codigo ?? null, price: x.precio ?? null,
    })),
  };
}

// La clave se genera al abrir el formulario: un doble toque devuelve
// el mismo producto en vez de crear dos.
export async function crearProducto(companyId: string, clave: string, nuevo: NuevoProducto): Promise<string> {
  const { data, error } = await supabaseErp.rpc('create_product', {
    p_company: companyId, p_key: clave, p_payload: aPayload(nuevo),
  });
  if (error) falla(error, 'No fue posible crear el producto.');
  return data;
}

export async function archivarProducto(productoId: string, archivar: boolean): Promise<void> {
  const { error } = await supabaseErp.from('products').update({ archived: archivar }).eq('id', productoId);
  if (error) falla(error, archivar ? 'No fue posible archivar el producto.' : 'No fue posible recuperar el producto.');
}
