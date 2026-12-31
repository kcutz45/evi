/**
 * empresaService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Empresas del usuario (con sus roles), crear una empresa
 *            (Dueño) y contar las autorizaciones pendientes.
 *
 * POR QUÉ EXISTE: Única capa que conoce companies, company_members y
 *            approval_requests. RLS ya filtra: cada quien recibe solo
 *            las empresas donde es miembro (el Dueño, todas).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, types/erp.ts
 * USADO EN:   hooks/useEmpresas.ts, hooks/useNotificaciones.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { conPermisos, permisosEfectivos } from '@/lib/permisosEquipo';
import { supabaseErp } from '@/lib/supabaseErp';
import type { DatosNegocio, Empresa, NuevaEmpresa, Rubro } from '@/types/erp';

export async function listarMisEmpresas(userId: string): Promise<Empresa[]> {
  const [empresas, membresias, ajustes, delPuesto] = await Promise.all([
    supabaseErp.from('companies').select('id, code, name, nit, business_line').eq('active', true).order('code'),
    supabaseErp.from('company_members').select('company_id, role_code').eq('user_id', userId).eq('active', true),
    supabaseErp.from('member_permission_grants').select('company_id, permission_code, active, denied').eq('user_id', userId),
    supabaseErp.from('role_permissions').select('role_code, permission_code'),
  ]);
  if (empresas.error) throw new Error(mensajeErp(empresas.error, 'No fue posible cargar sus empresas.'), { cause: empresas.error });
  if (membresias.error) throw new Error(mensajeErp(membresias.error, 'No fue posible cargar sus roles.'), { cause: membresias.error });

  if (delPuesto.error) throw new Error(mensajeErp(delPuesto.error, 'No fue posible cargar sus permisos.'), { cause: delPuesto.error });

  const rolesEn = (id: string): string[] => {
    const roles = membresias.data.filter((m) => m.company_id === id).map((m) => m.role_code);
    // Si no cargan, entra con lo de su puesto: la base valida igual.
    const suyos = (ajustes.data ?? []).filter((a) => a.company_id === id);
    const codigos = (lista: { permission_code: string }[]) => lista.map((x) => x.permission_code);
    return conPermisos(roles, permisosEfectivos(codigos(delPuesto.data.filter((p) => roles.includes(p.role_code))),
      codigos(suyos.filter((a) => a.active)), codigos(suyos.filter((a) => a.denied))));
  };
  // Solo donde la persona figura en el equipo (66_cada_quien_su_negocio.sql lo exige también en la base).
  const suyas = new Set(membresias.data.map((m) => m.company_id));
  return empresas.data.filter((e) => suyas.has(e.id)).map((e) => ({
    id: e.id,
    codigo: e.code,
    nombre: e.name,
    nit: e.nit,
    rubro: e.business_line,
    roles: rolesEn(e.id),
  }));
}

export async function crearEmpresa(nueva: NuevaEmpresa): Promise<string> {
  const { data, error } = await supabaseErp.rpc('create_company', {
    p_code: nueva.codigo,
    p_name: nueva.nombre,
    p_nit: nueva.nit,
    p_business_line: nueva.rubro,
  });
  if (error?.code === '23505') throw new Error('Ya existe una empresa con ese código.', { cause: error });
  if (error) throw new Error(mensajeErp(error, 'No fue posible crear la empresa.'), { cause: error });
  return data;
}

export async function registrarEmpresa(nombre: string, rubro: Rubro): Promise<string> {
  const { data, error } = await supabaseErp.rpc('register_my_company', { p_name: nombre, p_business_line: rubro });
  if (error) throw new Error(mensajeErp(error, 'No fue posible registrar la empresa. Intente nuevamente.'), { cause: error });
  return data;
}

// Solo el Dueño (66_cada_quien_su_negocio.sql). Sin permiso la base no da error: responde cero filas.
export async function actualizarEmpresa(companyId: string, d: DatosNegocio): Promise<void> {
  const { data, error } = await supabaseErp.from('companies').update({ name: d.nombre, nit: d.nit }).eq('id', companyId).select('id');
  if (error) throw new Error(mensajeErp(error, 'No fue posible guardar los datos del negocio.'), { cause: error });
  if (data.length === 0) throw new Error('Solo el Dueño puede cambiar los datos del negocio.');
}

export async function contarPendientes(companyId: string): Promise<number> {
  const { count, error } = await supabaseErp
    .from('approval_requests')
    .select('id', { count: 'exact', head: true })
    .eq('company_id', companyId)
    .eq('status', 'pendiente');
  if (error) throw new Error(mensajeErp(error, 'No fue posible contar los pendientes.'), { cause: error });
  return count ?? 0;
}
