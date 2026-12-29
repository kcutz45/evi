/**
 * historialProductoService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que la ficha de un producto pide aparte: sus compras con
 *            proveedor y costo, los cambios de precio y la marca
 *            «disponible para la venta» de cada presentación.
 *
 * POR QUÉ EXISTE: El dueño quiere consultar, sin salir del producto, a
 *            quién y a cuánto lo ha comprado. Va aparte de precioService
 *            porque solo se carga al abrir cada pestaña.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/recepcion.ts (factorGuardado), lib/dates.ts
 * USADO EN:   hooks/useHistorialProducto.ts, hooks/useFichaProducto.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { hoyGT } from '@/lib/dates';
import { mensajeErp } from '@/lib/erpErrores';
import { factorGuardado } from '@/lib/recepcion';
import { supabaseErp } from '@/lib/supabaseErp';
import type { CambioPrecio, CompraProducto } from '@/types/historialProducto';

// Alcanza para años de compras de un mismo producto.
const MAX_COMPRAS = 500;
const MAX_CAMBIOS = 200;

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

const compraSchema = z.object({
  id: z.string(), variant_id: z.string(), presentation_id: z.string(),
  quantity: z.coerce.number(), factor: z.coerce.number(), unit_cost: z.coerce.number(), cost_as_paid: z.boolean(), is_bonus: z.boolean(),
  purchase_receipts: z.object({
    number: z.string().nullable(), business_date: z.string(), supplier_id: z.string(),
    suppliers: z.object({ name: z.string(), tax_regime: z.string() }).nullable(),
  }),
});

// Costos como los cobró el proveedor.
export async function listarComprasProducto(companyId: string, variantes: string[]): Promise<CompraProducto[]> {
  const { data, error } = await supabaseErp.from('purchase_receipt_lines')
    .select('id, variant_id, presentation_id, quantity, factor, unit_cost, cost_as_paid, is_bonus, purchase_receipts!inner(company_id, status, number, business_date, supplier_id, suppliers(name, tax_regime))')
    .in('variant_id', variantes).eq('purchase_receipts.company_id', companyId).eq('purchase_receipts.status', 'confirmada')
    // Ordena las líneas por la fecha de su compra: si se llega al tope, se pierden las más viejas.
    .order('purchase_receipts(business_date)', { ascending: false }).limit(MAX_COMPRAS);
  if (error) falla(error, 'No fue posible cargar las compras del producto.');
  return z.array(compraSchema).parse(data ?? []).map((l) => {
    const r = l.purchase_receipts;
    const costo = l.unit_cost * factorGuardado(r.suppliers?.tax_regime === 'general', l.cost_as_paid);
    return {
      id: l.id, fecha: r.business_date, numero: r.number, proveedorId: r.supplier_id, proveedor: r.suppliers?.name ?? 'Sin proveedor',
      varianteId: l.variant_id, presentacionId: l.presentation_id, cantidad: l.quantity, unidades: l.quantity * l.factor,
      costo, costoUnidad: costo / l.factor, bonificacion: l.is_bonus,
    };
  }).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

const precioSchema = z.object({
  id: z.string(), price_list_id: z.string(), presentation_id: z.string(), variant_id: z.string().nullable(),
  min_qty: z.coerce.number(), price: z.coerce.number(), valid_from: z.string(),
});

// Del cambio más nuevo al más viejo, con el precio que reemplazó.
export async function listarCambiosPrecio(companyId: string, presentaciones: string[]): Promise<CambioPrecio[]> {
  const { data, error } = await supabaseErp.from('prices')
    .select('id, price_list_id, presentation_id, variant_id, min_qty, price, valid_from')
    .eq('company_id', companyId).in('presentation_id', presentaciones).order('valid_from', { ascending: false }).limit(MAX_CAMBIOS);
  if (error) falla(error, 'No fue posible cargar los cambios de precio.');
  const filas = z.array(precioSchema).parse(data ?? []);
  const clave = (f: (typeof filas)[number]) => `${f.price_list_id}|${f.presentation_id}|${f.variant_id ?? ''}|${f.min_qty}`;
  return filas.map((f, i) => ({
    id: f.id, fecha: hoyGT(new Date(f.valid_from)), listaId: f.price_list_id, presentacionId: f.presentation_id, varianteId: f.variant_id,
    minimo: f.min_qty, precio: f.price, anterior: filas.slice(i + 1).find((x) => clave(x) === clave(f))?.price ?? null,
  // Al guardar una escala se reescriben todas: lo que quedó igual no es un cambio.
  })).filter((c) => c.precio !== c.anterior);
}

export async function cambiarVendible(companyId: string, presentaciones: string[], vendible: boolean): Promise<void> {
  const { data, error } = await supabaseErp.from('presentations').update({ sellable: vendible })
    .eq('company_id', companyId).in('id', presentaciones).select('id');
  if (error) falla(error, 'No fue posible cambiar la disponibilidad.');
  // Sin permiso la base no da error: simplemente no cambia nada.
  if ((data ?? []).length !== presentaciones.length) throw new Error('No tiene permiso para cambiar la disponibilidad de este producto.');
}
