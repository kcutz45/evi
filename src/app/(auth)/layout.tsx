/**
 * (auth)/layout.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Marco de entrar, registrarse y recuperar: degradado con
 *            ondas y una hoja redondeada con el formulario. En celular
 *            la hoja sube desde abajo; en PC ocupa el lado derecho.
 *
 * POR QUÉ EXISTE: Diseño pedido por el dueño (24-dic-2026) a partir de
 *            sus referencias. La hoja crece con su contenido, así el
 *            formulario se puede desplazar en pantallas bajas.
 *
 * DEPENDE DE: components/auth/{OndasAcceso,PortadaAcceso}.tsx, components/mascota/Gatita.tsx
 * ---------------------------------------------------------------
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { OndasAcceso } from '@/components/auth/OndasAcceso';
import { PortadaAcceso } from '@/components/auth/PortadaAcceso';
import { Gatita } from '@/components/mascota/Gatita';
import { LogoEvi } from '@/components/ui/Logo';
import { RUTA_LANDING } from '@/lib/routes';

// En PC, el borde curvo entre la portada y la hoja.
function Curva() {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-y-0 left-px hidden h-full w-32 -translate-x-full fill-surface lg:block xl:w-48">
      <path d="M0 0 C 8 26 92 34 92 64 C 92 82 62 90 48 100 L 101 100 L 101 0 Z" />
    </svg>
  );
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-acceso text-dark lg:grid lg:grid-cols-[1.15fr_1fr]">
      <div className="absolute inset-0 -z-10"><OndasAcceso /></div>
      <PortadaAcceso />
      <header className="flex flex-col items-center gap-5 px-6 pt-8 lg:hidden">
        <Link href={RUTA_LANDING} aria-label="EVI, volver a la página de inicio"><LogoEvi variante="blanco" className="w-16" /></Link>
        <Gatita pose="atenta" prioridad className="-mb-7 -mt-8 h-auto w-60" />
      </header>
      <div className="relative flex flex-1 flex-col gap-8 rounded-t-[36px] bg-surface px-6 pb-6 pt-9 motion-safe:animate-asoma lg:animate-none lg:rounded-none lg:pt-10">
        <Curva />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col lg:justify-center">{children}</div>
        <p className="text-center text-xs text-muted-soft">© EVI · Gestión comercial y punto de venta</p>
      </div>
    </main>
  );
}
