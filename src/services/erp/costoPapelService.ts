/**
 * costoPapelService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El último costo de compra de cada variante tal como venía
 *            en el comprobante (con IVA si el proveedor es régimen
 *            general), por unidad base.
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

const compraSchema = z.object({ id: z.string(), suppliers: z.union([z.object({ tax_regime: z.string() }), z.array(z.object({ tax_regime: z.string() }))]).nullable() });
const lineaSchema = z.object({ receipt_id: z.string(), variant_id: z.string(), unit_cost: z.coerce.number(), factor: z.coerce.number() });

const regimen = (s: z.infer<typeof compraSchema>['suppliers']) => (Array.isArray(s) ? s[0]?.tax_regime : s?.tax_regime) ?? 'general';

function falla(error: unknown): never {
  throw new Error(mensajeErp(error, 'No pudimos traer los últimos costos de compra.'), { cause: error });
}

// variante → costo por unidad base como venía en el papel de su última compra.
export async function cargarCostoPapel(companyId: string): Promise<Map<string, number>> {
  const compras = await supabaseErp.from('purchase_receipts').select('id, suppliers(tax_regime)')
    .eq('company_id', companyId).eq('status', 'confirmada').order('confirmed_at', { ascending: false }).limit(ULTIMAS_COMPRAS);
  if (compras.error) falla(compras.error);
  const lista = z.array(compraSchema).parse(compras.data ?? []);
  if (lista.length === 0) return new Map();
  const lineas = await supabaseErp.from('purchase_receipt_lines').select('receipt_id, variant_id, unit_cost, factor')
    .in('receipt_id', lista.map((c) => c.id)).eq('is_bonus', false);
  if (lineas.error) falla(lineas.error);
  const porCompra = new Map<string, z.infer<typeof lineaSchema>[]>();
  for (const l of z.array(lineaSchema).parse(lineas.data ?? [])) porCompra.set(l.receipt_id, [...(porCompra.get(l.receipt_id) ?? []), l]);
  // De la más nueva a la más vieja: la primera que trae la variante manda.
  const papel = new Map<string, number>();
  for (const c of lista) {
    const iva = factorIva(regimen(c.suppliers) === 'general');
    for (const l of porCompra.get(c.id) ?? []) {
      if (!papel.has(l.variant_id) && l.unit_cost > 0) papel.set(l.variant_id, (l.unit_cost * iva) / l.factor);
    }
  }
  return papel;
}
