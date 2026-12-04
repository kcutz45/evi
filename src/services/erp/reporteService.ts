/**
 * reporteService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pide el reporte del mes para el contador
 *            (accountant_month_report) y lo valida.
 *
 * POR QUÉ EXISTE: Única capa que habla con la RPC del reporte; si la
 *            base devuelve algo con otra forma, se avisa aquí y no se
 *            pinta un reporte a medias.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/reporteContador.ts
 * USADO EN:   hooks/useReporteContador.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { reporteMesSchema, type ReporteMes } from '@/lib/reporteContador';
import { supabaseErp } from '@/lib/supabaseErp';

// inicioDeMes = 'AAAA-MM-01' (como lo da lib/dates.ts).
export async function cargarReporteMes(companyId: string, inicioDeMes: string): Promise<ReporteMes> {
  const anio = Number(inicioDeMes.slice(0, 4));
  const mes = Number(inicioDeMes.slice(5, 7));
  const { data, error } = await supabaseErp.rpc('accountant_month_report', { p_company: companyId, p_year: anio, p_month: mes });
  if (error) throw new Error(mensajeErp(error, 'No pudimos armar el reporte del mes.'), { cause: error });
  const r = reporteMesSchema.safeParse(data);
  if (!r.success) throw new Error('El reporte llegó incompleto. Volvé a intentar en un momento.', { cause: r.error });
  return r.data;
}
