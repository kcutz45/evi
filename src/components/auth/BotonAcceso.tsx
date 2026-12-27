/**
 * BotonAcceso.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El botón principal de las pantallas de acceso: píldora con
 *            el degradado de la marca y un círculo que gira mientras envía.
 *
 * POR QUÉ EXISTE: Dentro del ERP el botón principal es negro (Button);
 *            el acceso lleva la marca. Un solo lugar para todos sus usos.
 *
 * DEPENDE DE: lucide-react
 * USADO EN:   LoginForm, LoginPersonalForm, RegistroForm, RecuperarForm, NuevaContrasenaForm
 * ---------------------------------------------------------------
 */
import { LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';

export function BotonAcceso({ enviando, inactivo = false, children }: { enviando: boolean; inactivo?: boolean; children: ReactNode }) {
  return (
    <button type="submit" disabled={enviando || inactivo} aria-busy={enviando}
      className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-primary to-primary-deep px-6 text-[15px] font-semibold text-white shadow-float transition hover:brightness-110 active:scale-[0.99] disabled:cursor-default disabled:opacity-70 aria-busy:cursor-wait aria-busy:opacity-90">
      {enviando && <LoaderCircle size={19} strokeWidth={2.6} className="flex-none motion-safe:animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
