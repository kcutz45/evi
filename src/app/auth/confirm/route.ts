/**
 * auth/confirm/route.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: A donde llegan los enlaces de los correos de Supabase
 *            (recuperar contraseña, confirmar cuenta). Abre la sesión
 *            con el código del enlace y manda a la pantalla que sigue.
 *
 * POR QUÉ EXISTE: El enlace trae un código de un solo uso; hay que
 *            cambiarlo por una sesión EN EL SERVIDOR para que quede en
 *            las cookies y el middleware la vea. Acepta los dos formatos
 *            de Supabase: ?code=… (plantilla por defecto) y
 *            ?token_hash=…&type=… (plantilla personalizada).
 *
 * SEGURIDAD: "next" solo puede ser una ruta interna ("/algo"): así el
 *            enlace no puede usarse para mandar a alguien a otro sitio.
 *
 * DEPENDE DE: lib/supabaseServer.ts, lib/routes.ts
 * ---------------------------------------------------------------
 */
import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { RUTA_CUENTA_CONFIRMADA, RUTA_INICIO, RUTA_RECUPERAR } from '@/lib/routes';
import { createSupabaseServerClient } from '@/lib/supabaseServer';

function destinoSeguro(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : RUTA_INICIO;
}

type Cliente = ReturnType<typeof createSupabaseServerClient>;

// Abre la sesión con lo que trae el enlace; false = no se pudo.
async function abrirSesion(supabase: Cliente, params: URLSearchParams): Promise<boolean> {
  const code = params.get('code');
  const tokenHash = params.get('token_hash');
  const type = params.get('type') as EmailOtpType | null;
  if (code) return !(await supabase.auth.exchangeCodeForSession(code)).error;
  if (tokenHash && type) return !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  return false;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = destinoSeguro(searchParams.get('next'));
  const abierta = await abrirSesion(createSupabaseServerClient(), searchParams);

  if (next === RUTA_CUENTA_CONFIRMADA || searchParams.get('type') === 'signup') {
    // Con ?code= Supabase ya confirmó el correo. Si el enlace se abrió en otro navegador
    // (el del correo en el teléfono) no hay sesión, pero la cuenta sí quedó confirmada.
    const confirmada = abierta || searchParams.has('code');
    return NextResponse.redirect(`${origin}${RUTA_CUENTA_CONFIRMADA}${confirmada ? '' : '?enlace=vencido'}`);
  }
  return NextResponse.redirect(`${origin}${abierta ? next : `${RUTA_RECUPERAR}?enlace=vencido`}`);
}
