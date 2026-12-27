/**
 * authErrors.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Traduce los errores de Supabase Auth a mensajes en
 *            español de Guatemala que se pueden mostrar al usuario.
 *
 * POR QUÉ EXISTE: Supabase responde "Invalid login credentials" en
 *            inglés. Se traduce por el CÓDIGO del error (estable entre
 *            versiones) y no por el texto (que puede cambiar).
 *
 * DEPENDE DE: @supabase/supabase-js
 * USADO EN:   services/authService.ts
 * ---------------------------------------------------------------
 */
import { isAuthError, isAuthRetryableFetchError } from '@supabase/supabase-js';

const MENSAJES: Record<string, string> = {
  invalid_credentials: 'Correo o contraseña incorrectos.',
  user_already_exists: 'Ya existe una cuenta con este correo. Inicie sesión.',
  email_exists: 'Ya existe una cuenta con este correo. Inicie sesión.',
  weak_password: 'La contraseña es débil. Utilice una más larga.',
  email_address_invalid: 'El correo no es válido.',
  email_not_confirmed: 'El correo aún no ha sido confirmado. Revise su bandeja de entrada.',
  // El correo de prueba de Supabase solo envía a los miembros del proyecto (docs/VERCEL.md §4).
  email_address_not_authorized: 'No fue posible enviar el correo de confirmación. Comuníquese con soporte.',
  over_email_send_rate_limit: 'Demasiados intentos. Espere unos minutos e intente nuevamente.',
  over_request_rate_limit: 'Demasiados intentos. Espere unos minutos e intente nuevamente.',
  signup_disabled: 'El registro de cuentas no está disponible en este momento.',
  same_password: 'La contraseña nueva debe ser distinta de la anterior.',
  session_not_found: 'El enlace venció. Solicite uno nuevo.',
  // Supabase usa el mismo aviso para un código equivocado y uno vencido.
  otp_expired: 'El código no es correcto o ya venció. Verifíquelo o solicite otro.',
};

const MENSAJE_GENERICO = 'No fue posible completar la acción. Intente nuevamente.';
export const MENSAJE_SIN_CONEXION = 'Sin conexión con el servidor. Verifique su conexión a internet.';

export function traducirErrorAuth(error: unknown): string {
  if (isAuthRetryableFetchError(error)) return MENSAJE_SIN_CONEXION;
  if (isAuthError(error) && error.code) return MENSAJES[error.code] ?? MENSAJE_GENERICO;
  return MENSAJE_GENERICO;
}

// Código corto para la telemetría (signup_failed.reason). Nunca incluye
// el correo ni otros datos personales: solo el código del error.
export function codigoErrorAuth(error: unknown): string {
  if (isAuthRetryableFetchError(error)) return 'sin_conexion';
  if (isAuthError(error) && error.code) return error.code;
  return 'desconocido';
}
