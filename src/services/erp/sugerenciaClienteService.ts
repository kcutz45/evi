/**
 * sugerenciaClienteService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lee las últimas compras de un cliente y devuelve lo que suele
 *            llevar, con sus precios y existencia de hoy.
 *
 * POR QUÉ EXISTE: Única capa que consulta Supabase para esto. Cada quien ve solo las
 *            ventas que su rol permite (35_cierre_a_ciegas.sql): un vendedor puede
 *            ver menos sugerencias que el Dueño.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/sugerenciasCliente.ts, services/erp/ventaService.ts
 * USADO EN:   hooks/useSugerenciasCliente.ts
 * ---------------------------------------------------------------
 */
import type { ProductoMadre } from '@/lib/madreSchemas';
import { costumbresDe, type Costumbre } from '@/lib/sugerenciasCliente';
import { supabaseErp } from '@/lib/supabaseErp';
import { productosConLista } from './ventaService';

export interface Sugerencia extends Costumbre { producto: ProductoMadre }

const COMPRAS_RECIENTES = 20;
const MAXIMO = 12;

function falla(error: unknown): never {
  throw new Error('No fue posible cargar sus compras habituales.', { cause: error });
}

async function renglonesDe(ventas: string[]) {
  const { data, error } = await supabaseErp.from('sale_lines').select('sale_id, presentation_id').in('sale_id', ventas);
  if (error) falla(error);
  const ids = [...new Set(data.map((l) => l.presentation_id))];
  const { data: pres, error: e2 } = await supabaseErp.from('presentations').select('id, product_id').in('id', ids);
  if (e2) falla(e2);
  const producto = new Map(pres.map((p) => [p.id, p.product_id]));
  return data.flatMap((l) => {
    const productoId = producto.get(l.presentation_id);
    return productoId ? [{ ventaId: l.sale_id, presentacionId: l.presentation_id, productoId }] : [];
  });
}

export async function sugerenciasDeCliente(companyId: string, clienteId: string, listaId: string | null): Promise<Sugerencia[]> {
  const { data, error } = await supabaseErp.from('sales').select('id').eq('company_id', companyId).eq('customer_id', clienteId)
    .eq('status', 'confirmada').order('confirmed_at', { ascending: false }).limit(COMPRAS_RECIENTES);
  if (error) falla(error);
  if (data.length === 0) return [];
  const costumbres = costumbresDe(await renglonesDe(data.map((v) => v.id)), data.length).slice(0, MAXIMO);
  if (costumbres.length === 0) return [];
  const productos = new Map((await productosConLista(companyId, costumbres.map((c) => c.productoId), listaId)).map((p) => [p.productoId, p]));
  return costumbres.flatMap((c) => {
    const producto = productos.get(c.productoId);
    return producto ? [{ ...c, producto }] : [];
  });
}
