/**
 * api/erp/personal/route.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: POST crea al personal con teléfono y PIN; PATCH le cambia
 *            el PIN. Lo usa la pantalla de Miembros (solo el Dueño).
 *
 * POR QUÉ EXISTE: Crear cuentas necesita la llave de servicio, que no
 *            puede llegar al navegador (ver services/erp/personalServidor.ts).
 *
 * SEGURIDAD: Contra pedidos desde otro sitio (CSRF), además de las
 *            cookies SameSite=Lax de Supabase: el Origin, si viene, tiene
 *            que ser este sitio, y el tipo tiene que ser exactamente
 *            application/json (ese no se puede mandar sin preflight). El
 *            permiso lo decide la base con la sesión de quien llama.
 *
 * DEPENDE DE: lib/personal.ts, services/erp/personalServidor.ts
 * ---------------------------------------------------------------
 */
import { NextResponse, type NextRequest } from 'next/server';
import type { ZodTypeAny, z } from 'zod';
import { cambiarPinSchema, crearPersonalSchema } from '@/lib/personal';
import { cambiarPin, crearPersonal, type RespuestaPersonal } from '@/services/erp/personalServidor';

const HTTP_DATO = 400;
const HTTP_TIPO = 415;
const HTTP_PROHIBIDO = 403;
const DATO_INVALIDO = 'Revisá los datos: nombre, teléfono de 8 dígitos y PIN de 6 números.';

async function leer<S extends ZodTypeAny>(request: NextRequest, schema: S): Promise<z.output<S> | NextResponse> {
  const origen = request.headers.get('origin');
  if (origen && origen !== request.nextUrl.origin) {
    return NextResponse.json({ mensaje: 'Pedido no permitido.' }, { status: HTTP_PROHIBIDO });
  }
  const tipo = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (tipo !== 'application/json') return NextResponse.json({ mensaje: DATO_INVALIDO }, { status: HTTP_TIPO });
  const cuerpo: unknown = await request.json().catch(() => null);
  const r = schema.safeParse(cuerpo);
  // Con un esquema genérico (ZodTypeAny) Zod tipa el dato como any; aquí se recupera su tipo real.
  return r.success ? (r.data as z.output<S>) : NextResponse.json({ mensaje: DATO_INVALIDO }, { status: HTTP_DATO });
}

function responder(r: RespuestaPersonal): NextResponse {
  return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ mensaje: r.mensaje }, { status: r.status });
}

export async function POST(request: NextRequest) {
  const datos = await leer(request, crearPersonalSchema);
  return datos instanceof NextResponse ? datos : responder(await crearPersonal(datos));
}

export async function PATCH(request: NextRequest) {
  const datos = await leer(request, cambiarPinSchema);
  return datos instanceof NextResponse ? datos : responder(await cambiarPin(datos));
}
