/**
 * personalServidor.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Crear la cuenta del personal con teléfono y PIN, y
 *            cambiarle el PIN. Corre SOLO en el servidor.
 *
 * POR QUÉ EXISTE: Necesita la llave de servicio (Auth Admin). Cada paso
 *            pregunta primero a la base, con la sesión de quien llama, si
 *            es Dueño de la empresa (37_personal_pin.sql); el cliente con
 *            la llave de servicio se crea solo después de ese sí.
 *
 * DEPENDE DE: lib/supabaseAdmin.ts, lib/supabaseServer.ts, lib/personal.ts,
 *             lib/erpErrores.ts
 * USADO EN:   app/api/erp/personal/route.ts
 * ---------------------------------------------------------------
 */
import type { z } from 'zod';
import { codigoErp, mensajeErp } from '@/lib/erpErrores';
import { cambiarPinSchema, correoDePersonal, crearPersonalSchema } from '@/lib/personal';
import { createSupabaseAdminClient, type AdminSupabaseClient } from '@/lib/supabaseAdmin';
import { createSupabaseServerErpClient } from '@/lib/supabaseServer';

export type RespuestaPersonal = { ok: true } | { ok: false; status: number; mensaje: string };

const HTTP = { dato: 400, sesion: 401, permiso: 403, conflicto: 409, intentos: 429, servidor: 500 } as const;
const STATUS_POR_CODIGO: Record<string, number> = { SIN_SESION: HTTP.sesion, SIN_PERMISO: HTTP.permiso, SOLO_DUENO: HTTP.permiso };
const ERRORES_AUTH: Record<string, [number, string]> = {
  email_exists: [HTTP.conflicto, 'TELEFONO_EN_USO'],
  user_already_exists: [HTTP.conflicto, 'TELEFONO_EN_USO'],
  weak_password: [HTTP.dato, 'PIN_DEBIL'],
  over_request_rate_limit: [HTTP.intentos, 'DEMASIADOS_INTENTOS'],
};

function fallo(status: number, codigo: string): RespuestaPersonal {
  return { ok: false, status, mensaje: mensajeErp({ message: `${codigo}: ` }) };
}

function falloBase(error: unknown, porDefecto: string): RespuestaPersonal {
  const status = STATUS_POR_CODIGO[codigoErp(error) ?? ''] ?? HTTP.dato;
  return { ok: false, status, mensaje: mensajeErp(error, porDefecto) };
}

// Errores de Supabase Auth al crear o cambiar la contraseña (el PIN). Se
// registra el código, nunca el PIN ni el teléfono.
function falloAuth(error: unknown, porDefecto: string): RespuestaPersonal {
  const codigo = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  const conocido = ERRORES_AUTH[codigo];
  if (conocido) return fallo(conocido[0], conocido[1]);
  console.error('[api/erp/personal] Supabase Auth:', codigo || 'sin código');
  return { ok: false, status: HTTP.servidor, mensaje: porDefecto };
}

// Corre el paso con la llave de servicio; si algo lanza (red, 5xx), responde igual con JSON.
async function conLlave(paso: (admin: AdminSupabaseClient) => Promise<RespuestaPersonal>): Promise<RespuestaPersonal> {
  const admin = createSupabaseAdminClient();
  if (!admin) return fallo(HTTP.servidor, 'SIN_LLAVE_SERVIDOR');
  try {
    return await paso(admin);
  } catch (err) {
    console.error('[api/erp/personal] fallo inesperado:', err instanceof Error ? err.name : 'desconocido');
    return { ok: false, status: HTTP.servidor, mensaje: 'Algo falló en el servidor. Intente de nuevo.' };
  }
}

// Sin rol la cuenta no sirve: se borra para que el teléfono quede libre.
async function deshacer(admin: AdminSupabaseClient, userId: string, error: unknown): Promise<RespuestaPersonal> {
  const borrado = await admin.auth.admin.deleteUser(userId).catch((e: unknown) => ({ error: e }));
  if (borrado.error) {
    console.error('[api/erp/personal] no se pudo borrar la cuenta a medias:', userId);
    return fallo(HTTP.servidor, 'PERSONAL_A_MEDIAS');
  }
  return falloBase(error, 'No fue posible darle el rol. Intente de nuevo.');
}

export async function crearPersonal(p: z.output<typeof crearPersonalSchema>): Promise<RespuestaPersonal> {
  const db = createSupabaseServerErpClient();
  const chequeo = await db.rpc('staff_check_create', { p_company: p.companyId, p_role: p.rol });
  if (chequeo.error) return falloBase(chequeo.error, 'No fue posible crear a esa persona.');
  return conLlave(async (admin) => {
    const { data, error } = await admin.auth.admin.createUser({
      email: correoDePersonal(p.telefono), password: p.pin, email_confirm: true,
      user_metadata: { full_name: p.nombre },
      app_metadata: { evi_personal: true, telefono: p.telefono, evi_company: p.companyId },
    });
    if (error || !data.user) return falloAuth(error, 'No fue posible crear la cuenta. Intente de nuevo.');
    const userId = data.user.id;
    const rol = await db.rpc('add_staff_member', { p_company: p.companyId, p_user: userId, p_role: p.rol })
      .then((r) => r, (e: unknown) => ({ error: e }));
    return rol.error ? deshacer(admin, userId, rol.error) : { ok: true };
  });
}

export async function cambiarPin(p: z.output<typeof cambiarPinSchema>): Promise<RespuestaPersonal> {
  const db = createSupabaseServerErpClient();
  const chequeo = await db.rpc('staff_check_manage', { p_company: p.companyId, p_user: p.userId });
  if (chequeo.error) return falloBase(chequeo.error, 'No fue posible cambiar el PIN.');
  return conLlave(async (admin) => {
    const { error } = await admin.auth.admin.updateUserById(p.userId, { password: p.pin });
    return error ? falloAuth(error, 'No fue posible cambiar el PIN. Intente de nuevo.') : { ok: true };
  });
}
