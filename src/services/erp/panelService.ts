/**
 * panelService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pide a Supabase el resumen de «Hoy» (today_panel, SQL 43 y
 *            46) y guarda qué bloques ve cada persona (SQL 46).
 *
 * POR QUÉ EXISTE: El Panel junta ventas, pedidos, mínimos, cobros, pagos
 *            y turno en una sola llamada; la base decide qué parte manda
 *            según los permisos de quien entra.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/panelHoy.ts,
 *             lib/panelBloques.ts
 * USADO EN:   hooks/usePanelHoy.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { panelHoySchema, type PanelHoy } from '@/lib/panelHoy';
import { unaVez } from '@/lib/unaVez';
import { supabaseErp } from '@/lib/supabaseErp';

// El Dashboard y la campana lo piden al mismo tiempo.
export const cargarPanelHoy = (companyId: string): Promise<PanelHoy> => unaVez(`panel|${companyId}`, () => pedirPanelHoy(companyId));

async function pedirPanelHoy(companyId: string): Promise<PanelHoy> {
  const { data, error } = await supabaseErp.rpc('today_panel', { p_company: companyId });
  if (error) throw new Error(mensajeErp(error, 'No fue posible armar el resumen de hoy.'), { cause: error });
  const r = panelHoySchema.safeParse(data);
  if (!r.success) throw new Error('El resumen de hoy llegó incompleto. Vuelva a intentar en un momento.', { cause: r.error });
  return r.data;
}
