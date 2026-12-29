/**
 * costoVentaService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Leer el costo promedio de las variantes que van en una venta.
 *
 * POR QUÉ EXISTE: Es una consulta corta: en la caja no se carga el inventario completo.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts
 * USADO EN:   hooks/useCostosVenta.ts
 * ---------------------------------------------------------------
 */
import type { Costos } from '@/lib/costoVenta';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';

export async function costosDeVariantes(companyId: string, variantes: string[]): Promise<Costos> {
  if (variantes.length === 0) return {};
  const { data, error } = await supabaseErp.from('variant_costs').select('variant_id, avg_cost').eq('company_id', companyId).in('variant_id', variantes);
  if (error) throw new Error(mensajeErp(error, 'No fue posible cargar los costos.'), { cause: error });
  return Object.fromEntries(data.map((c) => [c.variant_id, Number(c.avg_cost)]));
}
