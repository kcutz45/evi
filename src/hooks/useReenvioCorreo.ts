/**
 * useReenvioCorreo.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reenvía el correo de confirmación y cuenta los segundos que
 *            faltan para poder pedir otro.
 *
 * POR QUÉ EXISTE: Supabase acepta un correo por minuto a cada persona; sin
 *            la cuenta, el segundo toque mostraría un error.
 *
 * DEPENDE DE: services/authService.ts, lib/routes.ts
 * USADO EN:   components/auth/RevisarCorreo.tsx, EnlaceVencido.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';
import { RUTA_CUENTA_CONFIRMADA, enlaceDeCorreo } from '@/lib/routes';
import * as authService from '@/services/authService';

const ESPERA_SEGUNDOS = 60;
const UN_SEGUNDO_MS = 1000;

export function useReenvioCorreo(recienEnviado: boolean) {
  const [espera, setEspera] = useState(recienEnviado ? ESPERA_SEGUNDOS : 0);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (espera === 0) return undefined;
    const reloj = window.setTimeout(() => setEspera((s) => s - 1), UN_SEGUNDO_MS);
    return () => window.clearTimeout(reloj);
  }, [espera]);

  const reenviar = async (correo: string): Promise<boolean> => {
    setEnviando(true);
    setError(null);
    try {
      await authService.reenviarConfirmacion(correo, enlaceDeCorreo(RUTA_CUENTA_CONFIRMADA));
      setEspera(ESPERA_SEGUNDOS);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible enviar el correo.');
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return { espera, enviando, error, reenviar };
}
