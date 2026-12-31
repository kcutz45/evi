/**
 * CuentaConfirmada.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «Cuenta confirmada»: lo que ve quien abre el enlace del correo.
 *
 * POR QUÉ EXISTE: El enlace llevaba a otra pantalla sin decir que la cuenta
 *            ya estaba lista (dueño, 27-dic-2026).
 *
 * DEPENDE DE: ./AvisoCuenta.tsx
 * USADO EN:   app/(auth)/cuenta-confirmada/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRight, CircleCheck } from 'lucide-react';
import { useEffect } from 'react';
import { abrirMemoria } from '@/lib/memoria';
import { RUTA_LOGIN } from '@/lib/routes';
import { AvisoCuenta } from './AvisoCuenta';

export function CuentaConfirmada() {
  // El enlace del correo pudo abrir otra cuenta: nada de quien usó antes este dispositivo.
  useEffect(abrirMemoria, []);
  return (
    <AvisoCuenta Icon={CircleCheck} titulo="Cuenta confirmada" texto="Su correo quedó verificado. Ingrese para registrar su empresa.">
      {/* Con recarga: si el enlace ya abrió la sesión, el middleware pasa de /login al inicio. */}
      <a href={RUTA_LOGIN}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full bg-primary px-6 text-[15px] font-semibold text-white shadow-float transition hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
        Ingresar <ArrowRight size={17} aria-hidden />
      </a>
    </AvisoCuenta>
  );
}
