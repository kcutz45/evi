/**
 * useConfirmacion.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Confirmar la cuenta con el código del correo y volver a
 *            enviarlo, con los segundos que faltan para pedir otro.
 *
 * POR QUÉ EXISTE: Supabase acepta un correo por minuto a cada persona. La
 *            cuenta sale de la hora de envío guardada: no se reinicia al
 *            recargar ni se atrasa con la pestaña en segundo plano.
 *
 * DEPENDE DE: services/authService.ts, lib/confirmacionPendiente.ts, lib/routes.ts
 * USADO EN:   components/auth/RevisarCorreo.tsx, EnlaceVencido.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';
import { ESPERA_REENVIO_MS, borrarPendiente, guardarPendiente, leerPendiente } from '@/lib/confirmacionPendiente';
import { RUTA_CUENTA_CONFIRMADA, enlaceDeCorreo } from '@/lib/routes';
import * as authService from '@/services/authService';

const UN_SEGUNDO_MS = 1000;
type Accion = 'enviando' | 'confirmando';

function faltan(correo: string): number {
  const pendiente = leerPendiente();
  if (!pendiente || pendiente.correo !== correo) return 0;
  return Math.max(0, Math.ceil((pendiente.enviadoEn + ESPERA_REENVIO_MS - Date.now()) / UN_SEGUNDO_MS));
}

export function useConfirmacion(correo: string) {
  const [espera, setEspera] = useState(0);
  const [accion, setAccion] = useState<Accion | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setEspera(faltan(correo));
    const reloj = window.setInterval(() => setEspera(faltan(correo)), UN_SEGUNDO_MS);
    return () => window.clearInterval(reloj);
  }, [correo]);

  // Envuelve la acción: espera, error y devuelve true si salió bien.
  const ejecutar = async (cual: Accion, hacer: () => Promise<void>): Promise<boolean> => {
    setAccion(cual);
    setError(null);
    try {
      await hacer();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible completar la acción.');
      return false;
    } finally {
      setAccion(null);
    }
  };

  const reenviar = (a: string = correo) => ejecutar('enviando', async () => {
    await authService.reenviarConfirmacion(a, enlaceDeCorreo(RUTA_CUENTA_CONFIRMADA));
    guardarPendiente(a);
    setEspera(faltan(a));
  });
  const confirmar = (codigo: string) => ejecutar('confirmando', async () => {
    await authService.confirmarConCodigo(correo, codigo);
    borrarPendiente();
  });

  return { espera, enviando: accion === 'enviando', confirmando: accion === 'confirmando', error, reenviar, confirmar };
}
