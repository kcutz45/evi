/**
 * personalService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Desde el navegador: crear al personal con teléfono y PIN,
 *            cambiarle el PIN y ajustarle los permisos.
 *
 * POR QUÉ EXISTE: Crear la cuenta y cambiar el PIN pasan por la ruta del
 *            servidor /api/erp/personal (necesita la llave de servicio);
 *            los permisos son una RPC normal (75_permisos_por_persona.sql).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/personal.ts
 * USADO EN:   hooks/usePersonalPin.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import type { ModoPermiso } from '@/lib/permisosEquipo';
import type { CambioDePin, NuevoPersonal } from '@/lib/personal';
import { supabaseErp } from '@/lib/supabaseErp';

const RUTA_API_PERSONAL = '/api/erp/personal';
const respuestaSchema = z.object({ mensaje: z.string() }).partial();

async function llamar(metodo: 'POST' | 'PATCH', cuerpo: NuevoPersonal | CambioDePin, porDefecto: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(RUTA_API_PERSONAL, {
      method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo),
    });
  } catch (err) {
    throw new Error(mensajeErp(err, porDefecto), { cause: err });
  }
  if (res.ok) return;
  const r = respuestaSchema.safeParse(await res.json().catch(() => null));
  throw new Error((r.success && r.data.mensaje) || porDefecto);
}

export function crearPersonal(datos: NuevoPersonal): Promise<void> {
  return llamar('POST', datos, 'No fue posible crear a esa persona.');
}

export function cambiarPinPersonal(datos: CambioDePin): Promise<void> {
  return llamar('PATCH', datos, 'No fue posible cambiar el PIN.');
}

export async function cambiarPermisoDe(companyId: string, userId: string, permiso: string, modo: ModoPermiso): Promise<void> {
  const { error } = await supabaseErp.rpc('set_member_permission_mode', {
    p_company: companyId, p_user: userId, p_permission: permiso, p_mode: modo,
  });
  if (error) throw new Error(mensajeErp(error, 'No fue posible cambiar el permiso.'), { cause: error });
}
