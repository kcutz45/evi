/**
 * productosVistaService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los productos que Vender muestra sin buscar: primero lo que
 *            más se ha vendido en el último mes, luego por nombre.
 *
 * POR QUÉ EXISTE: Sin lector ni teclado ágil no había qué tocar para
 *            empezar una venta (cliente, 27-dic-2026).
 *
 * DEPENDE DE: lib/supabaseErp.ts, services/erp/ventaService.ts
 * USADO EN:   hooks/useProductosVista.ts
 * ---------------------------------------------------------------
 */
import { sumarDias } from '@/lib/calendarioPedidos';
import { hoyGT } from '@/lib/dates';
import { mensajeErp } from '@/lib/erpErrores';
import type { ProductoMadre } from '@/lib/madreSchemas';
import { ordenarVista } from '@/lib/productosVista';
import { supabaseErp } from '@/lib/supabaseErp';
import { nombresParaVender, productosConLista } from './ventaService';

const DIAS_RECIENTES = 30;
// Muestra suficiente para saber qué se vende más; no es un reporte.
const LINEAS_MAXIMAS = 1000;

export interface VistaProductos { productos: ProductoMadre[]; total: number }

// producto → en cuántas líneas de venta apareció. Cada quien cuenta solo las ventas que puede ver.
async function vecesVendido(companyId: string): Promise<Map<string, number>> {
  const veces = new Map<string, number>();
  const ventas = await supabaseErp.from('sale_lines').select('presentation_id, sales!inner(company_id, status, business_date)')
    .eq('sales.company_id', companyId).eq('sales.status', 'confirmada').gte('sales.business_date', sumarDias(hoyGT(), -DIAS_RECIENTES))
    .limit(LINEAS_MAXIMAS);
  const lineas = ventas.data ?? [];
  if (lineas.length === 0) return veces;
  const pres = await supabaseErp.from('presentations').select('id, product_id').in('id', Array.from(new Set(lineas.map((l) => l.presentation_id))));
  const productoDe = new Map((pres.data ?? []).map((p) => [p.id, p.product_id]));
  lineas.forEach((l) => {
    const id = productoDe.get(l.presentation_id);
    if (id) veces.set(id, (veces.get(id) ?? 0) + 1);
  });
  return veces;
}

export async function productosALaVista(companyId: string, listaId: string | null, limite: number): Promise<VistaProductos> {
  try {
    // Si no se puede leer lo vendido, se muestran por nombre.
    const [nombres, veces] = await Promise.all([nombresParaVender(companyId), vecesVendido(companyId)]);
    const ids = [...nombres].sort((a, b) => (veces.get(b.id) ?? 0) - (veces.get(a.id) ?? 0)).slice(0, limite).map((n) => n.id);
    if (ids.length === 0) return { productos: [], total: 0 };
    return { productos: ordenarVista(await productosConLista(companyId, ids, listaId), ids), total: nombres.length };
  } catch (error) {
    throw new Error(mensajeErp(error, 'No fue posible mostrar los productos.'), { cause: error });
  }
}
