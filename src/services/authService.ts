/**
 * authService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Registro, inicio y cierre de sesión, y lectura del
 *            usuario actual y de su perfil.
 *
 * POR QUÉ EXISTE: Es la única capa que habla con Supabase Auth. No sabe
 *            que React existe (§2.1): useAuth la orquesta y los
 *            componentes nunca la importan.
 *
 * REGLA:     El perfil en `user_profiles` (base del ERP) lo crea SOLO
 *            el trigger on_new_user (supabase/erp/13). Aquí no se inserta:
 *            el nombre viaja en options.data y el trigger lo lee de
 *            raw_user_meta_data ->> 'full_name'.
 *
 * ERRORES:   Las funciones lanzan Error con el mensaje ya traducido
 *            (authErrors.ts). `cause` conserva el error original para
 *            la telemetría.
 *
 * DEPENDE DE: lib/supabase.ts, lib/supabaseErp.ts, services/authErrors.ts, types/user.ts
 * USADO EN:   hooks/useAuth.ts, hooks/useEntrar.ts, hooks/useConfirmacion.ts
 * ---------------------------------------------------------------
 */
import { AuthApiError, type User } from '@supabase/supabase-js';
import { abrirMemoria, cerrarMemoria } from '@/lib/memoria';
import { supabase } from '@/lib/supabase';
import { supabaseErp } from '@/lib/supabaseErp';
import type { AuthUser, Profile } from '@/types/user';
import { traducirErrorAuth } from './authErrors';

export interface RegistroRespuesta {
  usuario: AuthUser | null;
  // false cuando el proyecto exige confirmar el correo: hay cuenta,
  // pero todavía no hay sesión.
  tieneSesion: boolean;
}

function toAuthUser(user: User): AuthUser {
  return { id: user.id, email: user.email ?? '' };
}

function fallar(error: unknown): never {
  throw new Error(traducirErrorAuth(error), { cause: error });
}

export async function registrarse(
  nombre: string,
  correo: string,
  contrasena: string,
  volverA: string,
): Promise<RegistroRespuesta> {
  const { data, error } = await supabase.auth.signUp({
    email: correo,
    password: contrasena,
    // La clave se llama full_name porque así la lee el trigger.
    options: { data: { full_name: nombre }, emailRedirectTo: volverA },
  });
  if (error) fallar(error);
  // Con un correo ya confirmado, Supabase responde bien pero no envía nada: viene sin identidades.
  if (data.user?.identities?.length === 0) fallar(new AuthApiError('User already registered', 422, 'user_already_exists'));
  if (data.session) abrirMemoria();
  return {
    usuario: data.user ? toAuthUser(data.user) : null,
    tieneSesion: data.session !== null,
  };
}

export async function reenviarConfirmacion(correo: string, volverA: string): Promise<void> {
  const { error } = await supabase.auth.resend({ type: 'signup', email: correo, options: { emailRedirectTo: volverA } });
  if (error) fallar(error);
}

// Confirma el correo y deja la sesión abierta en este navegador.
export async function confirmarConCodigo(correo: string, codigo: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ email: correo, token: codigo, type: 'email' });
  if (error) fallar(error);
  abrirMemoria();
}

export async function iniciarSesion(correo: string, contrasena: string): Promise<AuthUser> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: correo,
    password: contrasena,
  });
  if (error) fallar(error);
  abrirMemoria();
  return toAuthUser(data.user);
}

// Después de un intento rechazado: ¿la cuenta existe? null = no se puede
// saber (muchas consultas seguidas): se muestra el mensaje general.
export async function existeCuenta(correo: string): Promise<boolean | null> {
  const { data, error } = await supabaseErp.rpc('login_account_status', { p_email: correo });
  if (error || data === 'limite') return null;
  return data === 'existe';
}

// El cajero y el vendedor van directo a vender; los demás, al Panel.
export async function soloVende(userId: string): Promise<boolean> {
  const [{ data, error }, quitado] = await Promise.all([
    supabaseErp.from('company_members').select('role_code').eq('user_id', userId).eq('active', true),
    supabaseErp.from('member_permission_grants').select('company_id').eq('user_id', userId).eq('permission_code', 'venta.confirmar').eq('denied', true).limit(1),
  ]);
  // Si le quitaron vender, no se le manda ahí (75_permisos_por_persona.sql).
  if (error || data.length === 0 || (quitado.data ?? []).length > 0) return false;
  return data.every((m) => m.role_code === 'cajero' || m.role_code === 'vendedor');
}

// 'local': solo este navegador. Por defecto Supabase cierra la sesión de la
// persona en todos sus dispositivos (salir en la caja la sacaba del teléfono).
export async function cerrarSesion(): Promise<void> {
  cerrarMemoria();
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (!error) return;
  // Sigue adentro: se vuelve a guardar como siempre.
  abrirMemoria();
  fallar(error);
}

// getUser() y no getSession(): getUser valida el token contra el
// servidor de Supabase; getSession solo lee la cookie, que el navegador
// podría tener vencida o alterada.
export async function obtenerUsuarioActual(): Promise<AuthUser | null> {
  const { data, error } = await supabase.auth.getUser();
  // Sin sesión, Supabase devuelve un error "Auth session missing": no es
  // una falla, simplemente no hay nadie conectado.
  if (error || !data.user) return null;
  return toAuthUser(data.user);
}

// RLS (user_profiles_read) deja leer solo el perfil propio (y los del equipo, al Dueño de la empresa).
export async function obtenerPerfil(userId: string): Promise<Profile | null> {
  const { data, error } = await supabaseErp
    .from('user_profiles')
    .select('id, full_name, is_owner')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw new Error('No fue posible cargar su perfil.', { cause: error });
  if (!data) return null;
  return { id: data.id, fullName: data.full_name, esDueno: data.is_owner };
}

// Avisa cuando la sesión cambia en OTRA pestaña o expira. Devuelve la
// función para dejar de escuchar (se llama al desmontar el hook).
export function escucharCierreDeSesion(alCerrar: () => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((evento) => {
    if (evento !== 'SIGNED_OUT') return;
    cerrarMemoria();
    alCerrar();
  });
  return () => data.subscription.unsubscribe();
}

// "¿Olvidaste tu contraseña?": Supabase manda un correo con un enlace
// que vuelve a /auth/confirm y de ahí a /nueva-contrasena. Si el correo
// no existe, Supabase igual responde bien: así nadie puede averiguar qué
// correos tienen cuenta.
export async function pedirRecuperacion(correo: string, volverA: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(correo, { redirectTo: volverA });
  if (error) fallar(error);
}

// Solo funciona con la sesión que abre el enlace del correo.
export async function cambiarContrasena(nueva: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password: nueva });
  if (error) fallar(error);
  // El enlace pudo abrir una cuenta distinta a la que usaba este dispositivo.
  abrirMemoria();
}
