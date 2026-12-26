/**
 * gerentesService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Traer todas las empresas con sus gerentes (dueño general).
 *
 * POR QUÉ EXISTE: owner_managers (47_gerentes.sql) es la única lectura
 *            que cruza empresas; la base solo le responde al dueño.
 *            Crear, suspender y cambiar el PIN ya viven en
 *            personalService.ts y miembrosService.ts.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/gerentes.ts
 * USADO EN:   hooks/useGerentes.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { empresasConGerentesSchema, type EmpresaConGerentes } from '@/lib/gerentes';
import { supabaseErp } from '@/lib/supabaseErp';

export async function listarGerentes(): Promise<EmpresaConGerentes[]> {
  const { data, error } = await supabaseErp.rpc('owner_managers');
  if (error) throw new Error(mensajeErp(error, 'No fue posible cargar a los gerentes.'), { cause: error });
  const r = empresasConGerentesSchema.safeParse(data);
  if (!r.success) throw new Error('La lista llegó incompleta. Vuelva a cargar.', { cause: r.error });
  return r.data;
}
