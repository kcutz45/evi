/**
 * miembrosService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Hablar con Supabase para el equipo de la empresa: listar,
 *            agregar por correo y activar o desactivar un rol.
 *
 * POR QUÉ EXISTE: Solo las RPC de 36_miembros.sql tocan company_members;
 *            exigen que quien llama sea el Dueño de la empresa.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/miembros.ts
 * USADO EN:   hooks/useMiembros.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { equipoSchema } from '@/lib/miembros';
import { supabaseErp } from '@/lib/supabaseErp';
import type { EquipoEmpresa } from '@/types/miembros';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

export async function listarEquipo(companyId: string): Promise<EquipoEmpresa> {
  const { data, error } = await supabaseErp.rpc('list_company_members', { p_company: companyId });
  if (error) falla(error, 'No fue posible cargar el equipo.');
  const r = equipoSchema.safeParse(data);
  if (!r.success) throw new Error('El equipo llegó incompleto. Vuelva a cargar.', { cause: r.error });
  return r.data;
}

export async function agregarMiembro(companyId: string, correo: string, rol: string): Promise<void> {
  const { error } = await supabaseErp.rpc('add_company_member', { p_company: companyId, p_email: correo, p_role: rol });
  if (error) falla(error, 'No fue posible agregar a esa persona.');
}

export async function cambiarRolActivo(companyId: string, userId: string, rol: string, activo: boolean): Promise<void> {
  const { error } = await supabaseErp.rpc('set_company_member_active', {
    p_company: companyId, p_user: userId, p_role: rol, p_active: activo,
  });
  if (error) falla(error, 'No fue posible cambiar el rol.');
}
