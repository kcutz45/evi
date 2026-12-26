/**
 * reporteNegocioService.ts
 *
 * PROPÓSITO:  Pide business_report (49_reporte_negocio.sql) y revisa su forma.
 * POR QUÉ EXISTE: Única capa que habla con esa RPC. Si la base todavía no la tiene,
 *             se dice con claridad en vez de un error técnico.
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/reporteNegocio.ts
 * USADO EN:   hooks/useReporteNegocio.ts
 */
import { mensajeErp } from '@/lib/erpErrores';
import { reporteNegocioSchema, type ReporteNegocio } from '@/lib/reporteNegocio';
import { supabaseErp } from '@/lib/supabaseErp';

// PostgREST: la función no existe en la base.
const SIN_FUNCION = 'PGRST202';

export async function cargarReporteNegocio(companyId: string, desde: string, hasta: string): Promise<ReporteNegocio> {
  const { data, error } = await supabaseErp.rpc('business_report', { p_company: companyId, p_desde: desde, p_hasta: hasta });
  if (error?.code === SIN_FUNCION) throw new Error('Este reporte necesita la actualización 49 de la base de datos.', { cause: error });
  if (error) throw new Error(mensajeErp(error, 'No fue posible armar el reporte.'), { cause: error });
  const r = reporteNegocioSchema.safeParse(data);
  if (!r.success) throw new Error('El reporte llegó incompleto. Intente nuevamente.', { cause: r.error });
  return r.data;
}
