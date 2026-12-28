/**
 * ventaService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Punto de venta: buscar un producto para vender (lector o
 *            texto), confirmar la venta con sus pagos y anularla con
 *            motivo.
 *
 * POR QUÉ EXISTE: Única capa que habla con pos_search (32_venta_por_madre.sql),
 *            confirm_sale y void_sale (10_rpc_ventas_caja.sql). La base
 *            valida precios, existencias y pagos; aquí solo se llama y se
 *            traduce el error.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/madreSchemas.ts,
 *             types/ventas.ts
 * USADO EN:   hooks/useBuscadorVenta.ts, hooks/useCobroVenta.ts
 * ---------------------------------------------------------------
 */
import type { NombreProducto } from '@/lib/busquedaTolerante';
import { MIN_LETRAS_BUSQUEDA_VENTA } from '@/lib/constants';
import { mensajeErp } from '@/lib/erpErrores';
import { leerTodo } from '@/lib/leerTodo';
import { supabaseErp } from '@/lib/supabaseErp';
import { busquedaMadreSchema, productoMadreSchema, type BusquedaMadre, type ProductoMadre } from '@/lib/madreSchemas';
import type { VentaPayload } from '@/types/ventas';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

const SIN_RESULTADOS: BusquedaMadre = { ubicaciones: [], codigo: null, noVendible: false, productos: [] };

// Código exacto → ese producto madre y qué leyó el lector. Texto → por nombre, marca o sabor.
export async function buscarMadre(companyId: string, cajaId: string, texto: string, listaId?: string): Promise<BusquedaMadre> {
  if (texto.trim().length < MIN_LETRAS_BUSQUEDA_VENTA) return SIN_RESULTADOS;
  const { data, error } = await supabaseErp.rpc('pos_search', {
    p_company: companyId, p_register: cajaId, p_query: texto, p_price_list: listaId,
  });
  if (error) falla(error, 'No fue posible buscar el producto.');
  const r = busquedaMadreSchema.safeParse(data);
  if (!r.success) throw new Error('La búsqueda llegó incompleta. Vuelva a intentar.', { cause: r.error });
  return r.data;
}

// Los productos del ticket con los precios de otra lista (54). null = Público.
export async function productosConLista(companyId: string, ids: string[], listaId: string | null): Promise<ProductoMadre[]> {
  const { data, error } = await supabaseErp.rpc('pos_products', {
    p_company: companyId, p_products: ids, ...(listaId ? { p_price_list: listaId } : {}),
  });
  if (error) falla(error, 'No fue posible leer los precios de este cliente.');
  const r = productoMadreSchema.array().safeParse(data);
  if (!r.success) throw new Error('Los precios llegaron incompletos. Vuelva a intentar.', { cause: r.error });
  return r.data;
}

// Solo nombres, para buscar parecidos cuando pos_search no halla nada.
export async function nombresParaVender(companyId: string): Promise<NombreProducto[]> {
  const { data, error } = await leerTodo((a, b) => supabaseErp.from('products').select('id, name, brand')
    .eq('company_id', companyId).eq('archived', false).order('name').order('id').range(a, b));
  if (error) falla(error, 'No fue posible buscar el producto.');
  return data.map((p) => ({ id: p.id, nombre: p.name, marca: p.brand }));
}

// clave: la misma en cada reintento, para que un doble toque no cobre dos veces.
export async function confirmarVenta(companyId: string, clave: string, venta: VentaPayload): Promise<string> {
  const { data, error } = await supabaseErp.rpc('confirm_sale', { p_company: companyId, p_key: clave, p_payload: venta });
  // Misma clave con otros pagos: el intento anterior sí se guardó (la red falló al responder).
  if (error?.message.startsWith('CLAVE_REUTILIZADA')) {
    throw new Error('Esta venta ya se guardó con otra forma de pago. Revise el Registro de ventas en Caja antes de cobrar otra vez.', { cause: error });
  }
  if (error) falla(error, 'No fue posible guardar la venta. Su ticket sigue aquí.');
  return data;
}

// El número V-… para el resultado del cobro; null si no se pudo leer (la venta ya quedó).
export async function numeroDeVenta(companyId: string, ventaId: string): Promise<string | null> {
  const { data, error } = await supabaseErp.from('sales').select('id, company_id, number')
    .eq('company_id', companyId).eq('id', ventaId).maybeSingle();
  if (error) return null;
  return data?.number ?? null;
}

// Solo ventas del turno abierto; después es devolución.
export async function anularVenta(companyId: string, ventaId: string, motivo: string): Promise<void> {
  const { error } = await supabaseErp.rpc('void_sale', { p_company: companyId, p_sale: ventaId, p_reason: motivo.trim() });
  if (error) falla(error, 'No fue posible anular la venta.');
}
