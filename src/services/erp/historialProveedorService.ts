/**
 * historialProveedorService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Trae las compras confirmadas a un proveedor entre dos fechas, con sus renglones.
 *
 * POR QUÉ EXISTE: La lista general de compras no trae los productos ni filtra por proveedor.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/recepcion.ts (factorGuardado), types/historialCompras.ts
 * USADO EN:   hooks/useComprasProveedor.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { factorGuardado } from '@/lib/recepcion';
import { supabaseErp } from '@/lib/supabaseErp';
import type { CompraProveedor } from '@/types/historialCompras';

// Supabase entrega como máximo 1000 filas por consulta: se piden todas las páginas.
const POR_PAGINA = 1000;
// Nombre que lleva la única variante de un producto sin sabores.
const SIN_SABOR = ['Único', 'Única', 'Estándar', 'General'];

const lineaSchema = z.object({
  id: z.string(), variant_id: z.string(), presentation_id: z.string(), quantity: z.coerce.number(), factor: z.coerce.number(),
  unit_cost: z.coerce.number(), cost_as_paid: z.boolean(), is_bonus: z.boolean(),
  presentations: z.object({ name: z.string() }).nullable(),
  product_variants: z.object({ name: z.string(), product_id: z.string(), products: z.object({ name: z.string() }).nullable() }).nullable(),
});
const compraSchema = z.object({
  id: z.string(), number: z.string().nullable(), business_date: z.string(),
  suppliers: z.object({ tax_regime: z.string() }).nullable(), purchase_receipt_lines: z.array(lineaSchema),
});

function nombreDe(v: z.infer<typeof lineaSchema>['product_variants']): string {
  const producto = v?.products?.name ?? 'Producto';
  return !v || SIN_SABOR.includes(v.name) || v.name === producto ? producto : `${producto} · ${v.name}`;
}

// Costos como los cobró el proveedor.
function mapear(c: z.infer<typeof compraSchema>): CompraProveedor {
  const general = c.suppliers?.tax_regime === 'general';
  const costoDe = (l: z.infer<typeof lineaSchema>) => l.unit_cost * factorGuardado(general, l.cost_as_paid);
  const renglones = c.purchase_receipt_lines.map((l) => ({
    id: l.id, clave: `${l.variant_id}|${l.presentation_id}`, descripcion: nombreDe(l.product_variants), presentacion: l.presentations?.name ?? '',
    cantidad: l.quantity, total: l.quantity * costoDe(l), bonificacion: l.is_bonus,
    productoId: l.product_variants?.product_id ?? '', varianteId: l.variant_id, factor: l.factor, costo: costoDe(l),
  }));
  return { id: c.id, numero: c.number, fecha: c.business_date, total: renglones.reduce((t, r) => t + r.total, 0), pendiente: 0, renglones };
}

// De la más nueva a la más vieja.
export async function listarComprasProveedor(companyId: string, proveedorId: string, desde: string, hasta: string): Promise<CompraProveedor[]> {
  const compras: CompraProveedor[] = [];
  for (let inicio = 0; ; inicio += POR_PAGINA) {
    const { data, error } = await supabaseErp.from('purchase_receipts')
      .select('id, number, business_date, suppliers(tax_regime), purchase_receipt_lines(id, variant_id, presentation_id, quantity, factor, unit_cost, cost_as_paid, is_bonus, presentations(name), product_variants(name, product_id, products(name)))')
      .eq('company_id', companyId).eq('supplier_id', proveedorId).eq('status', 'confirmada')
      .gte('business_date', desde).lte('business_date', hasta)
      .order('business_date', { ascending: false }).order('number', { ascending: false }).order('id')
      .range(inicio, inicio + POR_PAGINA - 1);
    if (error) throw new Error(mensajeErp(error, 'No fue posible cargar las compras a este proveedor.'), { cause: error });
    compras.push(...z.array(compraSchema).parse(data ?? []).map(mapear));
    if ((data ?? []).length < POR_PAGINA) return compras;
  }
}
