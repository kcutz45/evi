/**
 * useEntrar.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Iniciar sesión y, si falla, decir QUÉ dato falló: la cuenta
 *            (correo o teléfono) o la clave (contraseña o PIN).
 *
 * POR QUÉ EXISTE: Pedido del dueño (24-dic-2026). Supabase responde lo
 *            mismo en los dos casos; después de un rechazo se le pregunta
 *            a la base si la cuenta existe (47_gerentes.sql, con tope de
 *            consultas). Si no se puede saber, `campo` es null y el
 *            formulario muestra el mensaje general.
 *
 * DEPENDE DE: services/authService.ts, services/authErrors.ts,
 *             services/telemetryService.ts
 * USADO EN:   components/auth/LoginForm.tsx, LoginPersonalForm.tsx, EntrarConPin.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { RUTA_INICIO, RUTA_VENDER } from '@/lib/routes';
import { codigoErrorAuth } from '@/services/authErrors';
import * as authService from '@/services/authService';
import { track } from '@/services/telemetryService';

export type CampoLogin = 'cuenta' | 'clave';
export type ResultadoEntrar =
  | { ok: true; nombre: string; destino: string }
  // sinConfirmar: la cuenta existe, pero falta abrir el enlace del correo.
  | { ok: false; campo: CampoLogin | null; mensaje: string; sinConfirmar?: boolean };

async function porQueFallo(correo: string, err: unknown): Promise<ResultadoEntrar> {
  const mensaje = err instanceof Error ? err.message : 'No fue posible iniciar sesión. Intente nuevamente.';
  const codigo = codigoErrorAuth(err instanceof Error ? err.cause : err);
  if (codigo !== 'invalid_credentials') return { ok: false, campo: null, mensaje, sinConfirmar: codigo === 'email_not_confirmed' };
  const existe = await authService.existeCuenta(correo).catch(() => null);
  return { ok: false, campo: existe === null ? null : existe ? 'clave' : 'cuenta', mensaje };
}

export function useEntrar() {
  const [entrando, setEntrando] = useState(false);

  const entrar = async (correo: string, clave: string): Promise<ResultadoEntrar> => {
    setEntrando(true);
    try {
      const usuario = await authService.iniciarSesion(correo, clave);
      void track('login_succeeded');
      // Ya entró: si el nombre o el rol no cargan, igual pasa al Panel.
      const [perfil, soloVende] = await Promise.all([
        authService.obtenerPerfil(usuario.id).catch(() => null),
        authService.soloVende(usuario.id).catch(() => false),
      ]);
      return { ok: true, nombre: perfil?.fullName ?? '', destino: soloVende ? RUTA_VENDER : RUTA_INICIO };
    } catch (err) {
      setEntrando(false);
      return porQueFallo(correo, err);
    }
  };

  return { entrar, entrando };
}
