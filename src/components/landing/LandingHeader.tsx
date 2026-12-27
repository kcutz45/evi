/**
 * LandingHeader.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Barra superior fija de la portada: logotipo, enlaces de
 *            sección, registro e «Iniciar sesión».
 *
 * POR QUÉ EXISTE: Permite navegar a cualquier sección o entrar al sistema
 *            en un toque desde cualquier punto de la página. Las cápsulas
 *            con vidrio esmerilado se leen tanto sobre fondos claros como
 *            oscuros.
 *
 * DEPENDE DE: components/ui/Logo.tsx, lib/routes.ts
 * USADO EN:   app/page.tsx
 * ---------------------------------------------------------------
 */

import Link from 'next/link';
import { LogoEvi } from '@/components/ui/Logo';
import { RUTA_LOGIN, RUTA_REGISTRO } from '@/lib/routes';

export function LandingHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-4 py-3 sm:px-8 lg:px-16 lg:py-5">
      <a
        href="#inicio"
        aria-label="EVI, ir al inicio de la página"
        className="flex h-11 shrink-0 items-center rounded-full bg-white/90 px-4 ring-1 ring-noche/10 backdrop-blur-md transition hover:bg-white dark:bg-noche/90 dark:ring-white/15"
      >
        <LogoEvi className="w-14" />
      </a>
      <nav
        aria-label="Principal"
        className="flex h-11 items-center gap-1 rounded-full bg-white/90 p-1 text-sm font-medium text-noche ring-1 ring-noche/10 backdrop-blur-md"
      >
        <a href="#recorrido" className="hidden rounded-full px-3.5 py-2 transition hover:bg-cielo-palido md:block">
          Cómo funciona
        </a>
        <a href="#rubros" className="hidden rounded-full px-3.5 py-2 transition hover:bg-cielo-palido md:block">
          Rubros
        </a>
        <a href="#modulos" className="hidden rounded-full px-3.5 py-2 transition hover:bg-cielo-palido sm:block">
          Módulos
        </a>
        <Link
          href={RUTA_REGISTRO}
          className="hidden h-9 items-center rounded-full bg-cielo-palido px-4 font-semibold text-primary-dark transition hover:bg-cielo-claro sm:inline-flex"
        >
          Registrar
        </Link>
        <Link
          href={RUTA_LOGIN}
          className="flex h-9 shrink-0 items-center whitespace-nowrap rounded-full bg-primary px-4 font-semibold text-white transition hover:bg-primary-dark"
        >
          Iniciar sesión
        </Link>
      </nav>
    </header>
  );
}
