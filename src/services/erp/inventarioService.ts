/**
 * inventarioService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Leer ubicaciones, existencias, costos y lotes de la
 *            empresa, y confirmar documentos de inventario (inicial,
 *            ajuste, merma, traslado).
 *
 * POR QUÉ EXISTE: Única capa que habla con las tablas de inventario y
 *            con confirm_inventory_document. La existencia nunca se
 *            escribe directo: siempre es un documento con su Kardex.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/inventario.ts
 * USADO EN:   hooks/useInventario.ts, hooks/useInventarioInicial.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { armarExistencias, lotesConExistencia } from '@/lib/inventario';
import { leerTodo } from '@/lib/leerTodo';
import { supabaseErp } from '@/lib/supabaseErp';
import { codigoUbicacion } from '@/lib/ubicaciones';
import type { DatosInventario, Ubicacion } from '@/types/inventario';
import type { Json } from '@/types/supabaseErp';
import { listarProductos } from './productoService';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

export async function cargarInventario(companyId: string): Promise<DatosInventario> {
  const [productos, ubicaciones, niveles, costos, lotes] = await Promise.all([
    listarProductos(companyId),
    supabaseErp.from('locations').select('id, company_id, code, name, kind, is_sellable, archived')
      .eq('company_id', companyId).eq('kind', 'interna').eq('archived', false).order('is_sellable', { ascending: false }),
    leerTodo((a, b) => supabaseErp.from('stock_levels').select('company_id, variant_id, location_id, lot_id, quantity')
      .eq('company_id', companyId).neq('quantity', 0).order('variant_id').order('location_id').order('lot_id').range(a, b)),
    leerTodo((a, b) => supabaseErp.from('variant_costs').select('company_id, variant_id, avg_cost, last_cost').eq('company_id', companyId).order('variant_id').range(a, b)),
    leerTodo((a, b) => supabaseErp.from('lots').select('id, company_id, variant_id, code, expiry_date, blocked').eq('company_id', companyId).order('id').range(a, b)),
  ]);
  const error = ubicaciones.error ?? niveles.error ?? costos.error ?? lotes.error;
  if (error) falla(error, 'No fue posible cargar el inventario.');
  const filas = ubicaciones.data ?? [];
  return {
    productos,
    ubicaciones: filas.map((u) => ({ id: u.id, nombre: u.name, vendible: u.is_sellable })),
    existencias: armarExistencias(productos, new Set(filas.map((u) => u.id)), niveles.data ?? [], costos.data ?? [], lotes.data ?? []),
    lotes: lotesConExistencia(new Set(filas.map((u) => u.id)), niveles.data ?? [], lotes.data ?? []),
  };
}

// Vender (o no) desde una ubicación. Sin permiso la base no cambia ninguna fila: se avisa.
export async function ponerVendible(companyId: string, ubicacionId: string, vendible: boolean): Promise<void> {
  const { data, error } = await supabaseErp.from('locations').update({ is_sellable: vendible })
    .eq('company_id', companyId).eq('id', ubicacionId).select('id');
  if (error) falla(error, 'No fue posible cambiar la ubicación.');
  if (data.length === 0) throw new Error('Su rol no permite cambiar la ubicación de venta.');
}

export async function listarUbicaciones(companyId: string): Promise<Ubicacion[]> {
  const { data, error } = await supabaseErp.from('locations').select('id, company_id, code, name, kind, is_sellable, archived')
    .eq('company_id', companyId).eq('kind', 'interna').eq('archived', false).order('is_sellable', { ascending: false }).order('name');
  if (error) falla(error, 'No fue posible cargar las bodegas y tiendas.');
  return data.map((u) => ({ id: u.id, nombre: u.name, vendible: u.is_sellable }));
}

// La base solo lo permite al Dueño y al Gerente (config.editar).
export async function crearUbicacion(companyId: string, nombre: string, vendible: boolean): Promise<void> {
  const { error } = await supabaseErp.from('locations').insert({
    company_id: companyId, code: codigoUbicacion(nombre), name: nombre, kind: 'interna', is_sellable: vendible,
  });
  if (error?.code === '23505') throw new Error('Ya existe una con ese nombre.', { cause: error });
  if (error) falla(error, 'No fue posible crearla.');
}

export async function renombrarUbicacion(companyId: string, id: string, nombre: string): Promise<void> {
  const { data, error } = await supabaseErp.from('locations').update({ name: nombre }).eq('company_id', companyId).eq('id', id).select('id');
  if (error) falla(error, 'No fue posible cambiar el nombre.');
  if (data.length === 0) throw new Error('Su rol no puede cambiar las bodegas y tiendas.');
}

// p_payload como lo espera 11_rpc_compras_inventario.sql. Devuelve el id.
export async function confirmarDocumento(companyId: string, clave: string, payload: Json): Promise<string> {
  const { data, error } = await supabaseErp.rpc('confirm_inventory_document', {
    p_company: companyId, p_key: clave, p_payload: payload,
  });
  if (error) falla(error, 'No fue posible guardar el inventario.');
  return data;
}
