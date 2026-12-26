/**
 * ventasRecientesService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuánto se vendió de cada variante (en unidad base) en un
 *            rango de fechas.
 *
 * POR QUÉ EXISTE: La Recomendación de compras ordena por urgencia con
 *            el ritmo de venta: un producto que se vende rápido se acaba
 *            antes aunque esté sobre su mínimo de hoy.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts
 * USADO EN:   hooks/useRecomendacionCompras.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';

// Supabase devuelve a lo más 1000 filas por consulta: se pide por páginas.
const FILAS_POR_PAGINA = 1000;
// Tope de seguridad: 20 000 líneas en el rango alcanzan para una tienda.
const PAGINAS_MAXIMAS = 20;

const lineaSchema = z.object({ variant_id: z.string().nullable(), base_qty: z.coerce.number() });

async function pagina(companyId: string, desde: string, hasta: string, n: number) {
  const inicio = n * FILAS_POR_PAGINA;
  const { data, error } = await supabaseErp.from('sale_lines')
    .select('variant_id, base_qty, sales!inner(company_id, status, business_date)')
    .eq('sales.company_id', companyId).eq('sales.status', 'confirmada')
    .gte('sales.business_date', desde).lte('sales.business_date', hasta)
    .order('id').range(inicio, inicio + FILAS_POR_PAGINA - 1);
  if (error) throw new Error(mensajeErp(error, 'No fue posible traer las ventas recientes.'), { cause: error });
  return z.array(lineaSchema).parse(data ?? []);
}

// variante → unidades base vendidas entre «desde» y «hasta» (los combos no tienen variante y se omiten).
export async function cargarVendidoPorVariante(companyId: string, desde: string, hasta: string): Promise<Map<string, number>> {
  const vendido = new Map<string, number>();
  for (let n = 0; n < PAGINAS_MAXIMAS; n += 1) {
    const lineas = await pagina(companyId, desde, hasta, n);
    for (const l of lineas) {
      if (l.variant_id) vendido.set(l.variant_id, (vendido.get(l.variant_id) ?? 0) + l.base_qty);
    }
    if (lineas.length < FILAS_POR_PAGINA) break;
  }
  return vendido;
}
