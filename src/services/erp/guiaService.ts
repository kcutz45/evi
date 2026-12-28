/**
 * guiaService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Traer qué pasos de la guía de inicio ya se hicieron.
 *
 * POR QUÉ EXISTE: El avance se deduce de los datos reales de la empresa
 *            (getting_started, 48_registro.sql); nadie marca casillas.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/pasosArranque.ts
 * USADO EN:   hooks/useGuiaInicio.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { leerAvance, type AvanceGuia } from '@/lib/pasosArranque';
import { unaVez } from '@/lib/unaVez';
import { supabaseErp } from '@/lib/supabaseErp';

// El Dashboard y el paso en pantalla lo piden al mismo tiempo.
export const cargarAvanceGuia = (companyId: string): Promise<AvanceGuia> => unaVez(`guia|${companyId}`, () => pedirAvance(companyId));

async function pedirAvance(companyId: string): Promise<AvanceGuia> {
  const { data, error } = await supabaseErp.rpc('getting_started', { p_company: companyId });
  if (error) throw new Error(mensajeErp(error, 'No fue posible cargar el avance.'), { cause: error });
  const avance = leerAvance(data);
  if (!avance) throw new Error('No fue posible cargar el avance.');
  return avance;
}
