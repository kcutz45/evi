/**
 * precioService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Listas de precios (leer, crear, renombrar, archivar), la
 *            ficha de un producto con todos sus precios vigentes y
 *            guardar las escalas de una presentación en una lista.
 *
 * POR QUÉ EXISTE: Única capa que habla con price_lists, prices y las
 *            RPC de 16_rpc_precios.sql. Cambiar un precio cierra el
 *            vigente y crea otro en el servidor (queda la historia).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/armarProductos.ts
 * USADO EN:   hooks/useListasPrecios.ts, hooks/useFichaProducto.ts
 * ---------------------------------------------------------------
 */
import { armarProductos } from '@/lib/armarProductos';
import { mensajeErp } from '@/lib/erpErrores';
import { costoDeSabores } from '@/lib/sabores';
import { supabaseErp } from '@/lib/supabaseErp';
import type { ProductRow } from '@/types/catalogo';
import type { LocationRow, StockLevelRow } from '@/types/inventario';
import type { Escala, FichaProducto, ListaPrecios } from '@/types/precios';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

export async function listarListas(companyId: string): Promise<ListaPrecios[]> {
  const { data, error } = await supabaseErp.from('price_lists').select('*')
    .eq('company_id', companyId).order('is_default', { ascending: false }).order('name');
  if (error) falla(error, 'No fue posible cargar las listas de precios.');
  return data.map((l) => ({ id: l.id, nombre: l.name, principal: l.is_default, archivada: l.archived }));
}

export async function guardarLista(companyId: string, lista: { id?: string; nombre: string; archivada?: boolean }): Promise<string> {
  const { data, error } = await supabaseErp.rpc('save_price_list', {
    p_company: companyId,
    p_payload: { id: lista.id ?? null, name: lista.nombre, archived: lista.archivada ?? false },
  });
  if (error) falla(error, 'No fue posible guardar la lista.');
  return data;
}

// Solo ubicaciones reales: Proveedores, Ajuste… también tienen filas.
function existenciaPorUbicacion(niveles: StockLevelRow[], ubicaciones: LocationRow[]) {
  return ubicaciones
    .map((u) => ({ ubicacion: u.name, cantidad: niveles.filter((n) => n.location_id === u.id).reduce((t, n) => t + Number(n.quantity), 0) }))
    .filter((x) => x.cantidad > 0);
}

const sanitariosDe = (p: ProductRow): FichaProducto['sanitarios'] => ({
  concentracion: p.concentration ?? null, forma: p.pharmaceutical_form ?? null, laboratorio: p.laboratory ?? null, registro: p.sanitary_registry ?? null,
});

// Dos vueltas: primero el producto y sus presentaciones; luego códigos y
// precios solo de esas presentaciones (no de todo el catálogo).
export async function obtenerFicha(companyId: string, productoId: string): Promise<FichaProducto | null> {
  const [producto, variantes, presentaciones] = await Promise.all([
    supabaseErp.from('products').select('*').eq('company_id', companyId).eq('id', productoId).maybeSingle(),
    supabaseErp.from('product_variants').select('id, product_id, sku, name, min_stock, archived').eq('product_id', productoId).order('created_at'),
    supabaseErp.from('presentations').select('id, product_id, name, factor, sellable, valid_to')
      .eq('product_id', productoId).is('valid_to', null).order('factor'),
  ]);
  const error = producto.error ?? variantes.error ?? presentaciones.error;
  if (error) falla(error, 'No fue posible cargar el producto.');
  if (!producto.data) return null;

  const ids = (presentaciones.data ?? []).map((p) => p.id);
  const variantIds = (variantes.data ?? []).map((v) => v.id);
  const [codigos, precios, principal, costos, niveles, ubicaciones] = await Promise.all([
    supabaseErp.from('barcodes').select('id, code, presentation_id, variant_id, is_internal, valid_to').in('presentation_id', ids).is('valid_to', null),
    supabaseErp.from('prices').select('id, price_list_id, presentation_id, variant_id, min_qty, price, valid_to')
      .in('presentation_id', ids).is('valid_to', null),
    supabaseErp.from('price_lists').select('id').eq('company_id', companyId).eq('is_default', true).maybeSingle(),
    supabaseErp.from('variant_costs').select('company_id, variant_id, avg_cost, last_cost').in('variant_id', variantIds),
    supabaseErp.from('stock_levels').select('company_id, variant_id, location_id, lot_id, quantity').in('variant_id', variantIds).gt('quantity', 0),
    supabaseErp.from('locations').select('id, company_id, code, name, kind, is_sellable, archived').eq('company_id', companyId).eq('kind', 'interna'),
  ]);
  const error2 = codigos.error ?? precios.error ?? principal.error ?? costos.error ?? niveles.error ?? ubicaciones.error;
  if (error2) falla(error2, 'No fue posible cargar los precios.');

  const vigentes = precios.data ?? [];
  const reales = (niveles.data ?? []).filter((n) => (ubicaciones.data ?? []).some((u) => u.id === n.location_id));
  const [armado] = armarProductos({
    productos: [producto.data], variantes: variantes.data ?? [], presentaciones: presentaciones.data ?? [],
    codigos: codigos.data ?? [], precios: vigentes.filter((p) => Number(p.min_qty) === 1), listaPrincipal: principal.data?.id ?? null,
  });
  if (!armado) return null;
  return {
    producto: armado,
    precios: vigentes.map((p) => ({ ...p, min_qty: Number(p.min_qty), price: Number(p.price) })),
    // Solo lo que hay en tienda y bodega pesa en el costo (no las ubicaciones virtuales).
    costo: costoDeSabores(costos.data ?? [], reales),
    existencia: existenciaPorUbicacion(niveles.data ?? [], ubicaciones.data ?? []),
    porSabor: reales.reduce<Record<string, number>>((t, n) => ({ ...t, [n.variant_id]: (t[n.variant_id] ?? 0) + Number(n.quantity) }), {}),
    listaPrincipal: principal.data?.id ?? null,
    sanitarios: sanitariosDe(producto.data),
  };
}

// La clave se genera al abrir el editor: un doble toque no cierra y
// vuelve a crear los precios dos veces.
export async function guardarEscalas(
  companyId: string, clave: string, listaId: string, presentacionId: string, escalas: Escala[],
): Promise<void> {
  const { error } = await supabaseErp.rpc('set_prices', {
    p_company: companyId,
    p_key: clave,
    p_payload: {
      price_list_id: listaId,
      presentation_id: presentacionId,
      scales: escalas.map((e) => ({ min_qty: e.minimo, price: e.precio })),
    },
  });
  if (error) falla(error, 'No fue posible guardar los precios.');
}
