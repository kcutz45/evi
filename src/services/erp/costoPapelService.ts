/**
 * costoPapelService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La última compra de cada variante: a quién, cuándo y a
 *            qué costo por unidad base tal como venía en el comprobante
 *            (con IVA si el proveedor es régimen general).
 *
 * POR QUÉ EXISTE: La base guarda el costo de las compras a régimen
 *            general SIN IVA, y el de pequeño contribuyente o del
 *            inventario inicial tal como se escribió. Sugerir «promedio
 *            × 1.12» le sumaba IVA dos veces a lo que ya lo traía
 *            (COCA JUMBO: Q93.29 cuando se compró a Q83.29).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/recepcion.ts
 * USADO EN:   hooks/useCostoPapel.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { factorIva } from '@/lib/recepcion';
import { supabaseErp } from '@/lib/supabaseErp';

// Las compras más recientes que se miran: alcanza para el surtido de una tienda.
const ULTIMAS_COMPRAS = 300;

export interface UltimaCompra {
  costo: number;
  proveedorId: string | null;
  proveedor: string | null;
  fecha: string;
}

const proveedorSchema = z.object({ name: z.string(), tax_regime: z.string() });
const compraSchema = z.object({
  id: z.string(), supplier_id: z.string().nullable(), confirmed_at: z.string().nullable(),
  suppliers: z.union([proveedorSchema, z.array(proveedorSchema)]).nullable(),
});
const lineaSchema = z.object({ receipt_id: z.string(), variant_id: z.string(), unit_cost: z.coerce.number(), factor: z.coerce.number() });
type Compra = z.infer<typeof compraSchema>;

const proveedorDe = (s: Compra['suppliers']) => (Array.isArray(s) ? s[0] : s) ?? null;

function falla(error: unknown): never {
  throw new Error(mensajeErp(error, 'No pudimos traer las últimas compras.'), { cause: error });
}

async function lineasDe(ids: string[]) {
  const { data, error } = await supabaseErp.from('purchase_receipt_lines').select('receipt_id, variant_id, unit_cost, factor')
    .in('receipt_id', ids).eq('is_bonus', false);
  if (error) falla(error);
  const porCompra = new Map<string, z.infer<typeof lineaSchema>[]>();
  for (const l of z.array(lineaSchema).parse(data ?? [])) porCompra.set(l.receipt_id, [...(porCompra.get(l.receipt_id) ?? []), l]);
  return porCompra;
}

// variante → su última compra confirmada. Sin proveedor se guardó sin IVA, igual que régimen general (separaIva).
export async function cargarUltimasCompras(companyId: string): Promise<Map<string, UltimaCompra>> {
  const compras = await supabaseErp.from('purchase_receipts').select('id, supplier_id, confirmed_at, suppliers(name, tax_regime)')
    .eq('company_id', companyId).eq('status', 'confirmada').order('confirmed_at', { ascending: false }).limit(ULTIMAS_COMPRAS);
  if (compras.error) falla(compras.error);
  const lista = z.array(compraSchema).parse(compras.data ?? []);
  if (lista.length === 0) return new Map();
  const porCompra = await lineasDe(lista.map((c) => c.id));
  // De la más nueva a la más vieja: la primera que trae la variante manda.
  const ultima = new Map<string, UltimaCompra>();
  for (const c of lista) {
    const prov = proveedorDe(c.suppliers);
    const iva = factorIva(!prov || prov.tax_regime === 'general');
    for (const l of porCompra.get(c.id) ?? []) {
      if (ultima.has(l.variant_id) || l.unit_cost <= 0) continue;
      ultima.set(l.variant_id, { costo: (l.unit_cost * iva) / l.factor, proveedorId: c.supplier_id, proveedor: prov?.name ?? null, fecha: (c.confirmed_at ?? '').slice(0, 10) });
    }
  }
  return ultima;
}
