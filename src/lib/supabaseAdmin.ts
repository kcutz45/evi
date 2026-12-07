/**
 * supabaseAdmin.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cliente de Supabase con la llave de servicio, SOLO para el
 *            servidor: crea las cuentas del personal con PIN y les
 *            cambia el PIN (Auth Admin).
 *
 * POR QUÉ EXISTE: Crear una cuenta sin que la persona se registre no lo
 *            permite la llave pública. Esta llave salta el RLS por
 *            completo: por eso la ruta que la usa primero pregunta a la
 *            base, con la sesión de quien llama, si es Dueño
 *            (staff_check_create / staff_check_manage).
 *
 * REGLA:     Nunca en una variable NEXT_PUBLIC_* ni importado desde un
 *            componente. Se lee de process.env en cada uso.
 *
 * DEPENDE DE: lib/supabaseEnv.ts, SUPABASE_SERVICE_ROLE_KEY (ver .env.example)
 * USADO EN:   app/api/erp/personal/route.ts
 * ---------------------------------------------------------------
 */
import { createClient } from '@supabase/supabase-js';
import { supabaseUrl } from './supabaseEnv';

// Devuelve null si falta la llave: la ruta responde con un mensaje claro.
export function createSupabaseAdminClient() {
  if (typeof window !== 'undefined') throw new Error('supabaseAdmin solo corre en el servidor.');
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!llave) return null;
  return createClient(supabaseUrl, llave, { auth: { persistSession: false, autoRefreshToken: false } });
}

export type AdminSupabaseClient = NonNullable<ReturnType<typeof createSupabaseAdminClient>>;
