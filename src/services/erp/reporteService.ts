/**
 * reporteService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pide el reporte del mes para el contador
 *            (accountant_month_report) y el de ventas de un día o un mes
 *            (sales_report), y lo vendido de un producto en un período.
 *
 * POR QUÉ EXISTE: Única capa que habla con la RPC del reporte; si la
 *            base devuelve algo con otra forma, se avisa aquí y no se
 *            pinta un reporte a medias.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/reporteContador.ts, lib/reporteVentas.ts
 * USADO EN:   hooks/useReporteContador.ts, hooks/useReporteVentas.ts, hooks/useVentasProducto.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { reporteMesSchema, type ReporteMes } from '@/lib/reporteContador';
import { reporteVentasSchema, type ReporteVentas } from '@/lib/reporteVentas';
import { supabaseErp } from '@/lib/supabaseErp';
import { costosDeRenglonesVenta } from './costosService';

// inicioDeMes = 'AAAA-MM-01' (como lo da lib/dates.ts).
export async function cargarReporteMes(companyId: string, inicioDeMes: string): Promise<ReporteMes> {
  const anio = Number(inicioDeMes.slice(0, 4));
  const mes = Number(inicioDeMes.slice(5, 7));
  const { data, error } = await supabaseErp.rpc('accountant_month_report', { p_company: companyId, p_year: anio, p_month: mes });
  if (error) throw new Error(mensajeErp(error, 'No fue posible armar el reporte del mes.'), { cause: error });
  const r = reporteMesSchema.safeParse(data);
  if (!r.success) throw new Error('El reporte llegó incompleto. Vuelva a intentar en un momento.', { cause: r.error });
  return r.data;
}

// Ventas de un día o un mes (44_reporte_ventas.sql). desde/hasta: 'AAAA-MM-DD'.
export async function cargarReporteVentas(companyId: string, desde: string, hasta: string): Promise<ReporteVentas> {
  const { data, error } = await supabaseErp.rpc('sales_report', { p_company: companyId, p_desde: desde, p_hasta: hasta });
  if (error) throw new Error(mensajeErp(error, 'No fue posible armar el reporte de ventas.'), { cause: error });
  const r = reporteVentasSchema.safeParse(data);
  if (!r.success) throw new Error('El reporte de ventas llegó incompleto. Vuelva a intentar en un momento.', { cause: r.error });
  return r.data;
}

// cobrado/porCobrar: total y costo de las ventas pagadas y de las que quedan a crédito.
export interface MontoCosto { total: number; costo: number }
export interface DiaVendido { fecha: string; total: number; unidades: number }
export interface VentasProducto extends MontoCosto {
  unidades: number;
  ventas: number;
  cobrado: MontoCosto;
  porCobrar: MontoCosto;
  // Solo los días con ventas, del más viejo al más nuevo.
  dias: DiaVendido[];
}

const lineaVentaSchema = z.object({
  id: z.string(), sale_id: z.string(), base_qty: z.coerce.number(), line_total: z.coerce.number(),
  sales: z.object({ payment_status: z.string(), business_date: z.string() }),
});

type LineaVenta = z.infer<typeof lineaVentaSchema> & { unit_cost: number };
const sumar = (ls: LineaVenta[]): MontoCosto => ({
  total: ls.reduce((t, l) => t + l.line_total, 0), costo: ls.reduce((t, l) => t + l.base_qty * l.unit_cost, 0),
});

function porDia(lineas: LineaVenta[]): DiaVendido[] {
  const dias = new Map<string, DiaVendido>();
  for (const l of lineas) {
    const fecha = l.sales.business_date;
    const d = dias.get(fecha) ?? { fecha, total: 0, unidades: 0 };
    dias.set(fecha, { fecha, total: d.total + l.line_total, unidades: d.unidades + l.base_qty });
  }
  return [...dias.values()].sort((a, b) => a.fecha.localeCompare(b.fecha));
}

// Supabase entrega como máximo 1000 renglones por consulta: un producto muy
// vendido los pasa en un año, y sin pedir el resto el total saldría incompleto.
const POR_PAGINA = 1000;

// Lo vendido de un producto (sus variantes) en ventas confirmadas entre dos fechas.
export async function cargarVentasProducto(companyId: string, variantes: string[], desde: string, hasta: string): Promise<VentasProducto> {
  const lineas: LineaVenta[] = [];
  for (let inicio = 0; ; inicio += POR_PAGINA) {
    const { data, error } = await supabaseErp.from('sale_lines')
      .select('id, sale_id, base_qty, line_total, sales!inner(company_id, status, business_date, payment_status)')
      .in('variant_id', variantes).eq('sales.company_id', companyId).eq('sales.status', 'confirmada')
      .gte('sales.business_date', desde).lte('sales.business_date', hasta)
      .order('id').range(inicio, inicio + POR_PAGINA - 1);
    if (error) throw new Error(mensajeErp(error, 'No fue posible traer las ventas del producto.'), { cause: error });
    const pagina = z.array(lineaVentaSchema).parse(data ?? []);
    const costos = await costosDeRenglonesVenta(companyId, pagina.map((l) => l.id));
    lineas.push(...pagina.map((l) => ({ ...l, unit_cost: costos.get(l.id) ?? 0 })));
    if ((data ?? []).length < POR_PAGINA) break;
  }
  return {
    ...sumar(lineas),
    cobrado: sumar(lineas.filter((l) => l.sales.payment_status === 'pagada')),
    porCobrar: sumar(lineas.filter((l) => l.sales.payment_status !== 'pagada')),
    unidades: lineas.reduce((t, l) => t + l.base_qty, 0),
    ventas: new Set(lineas.map((l) => l.sale_id)).size,
    dias: porDia(lineas),
  };
}
