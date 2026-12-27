/**
 * Cierre.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Final de la portada: titular de cierre, accesos, la gatita
 *            descansando y el pie de página con enlaces rápidos.
 *
 * POR QUÉ EXISTE: Quien llegó hasta abajo solo necesita un botón claro
 *            para registrar su empresa o iniciar sesión, o volver a una
 *            sección anterior.
 *
 * DEPENDE DE: components/mascota/Gatita.tsx, components/auth/OndasAcceso.tsx,
 *             lib/routes.ts
 * USADO EN:   app/page.tsx
 * ---------------------------------------------------------------
 */

import Link from 'next/link';
import { OndasAcceso } from '@/components/auth/OndasAcceso';
import { Gatita } from '@/components/mascota/Gatita';
import { RUTA_LOGIN, RUTA_REGISTRO } from '@/lib/routes';

const ENLACES_PIE = [
  { href: '#inicio', texto: 'Inicio' },
  { href: '#recorrido', texto: 'Cómo funciona' },
  { href: '#rubros', texto: 'Rubros' },
  { href: '#modulos', texto: 'Módulos' },
];

function PiePagina() {
  return (
    <footer className="relative -mx-5 border-t border-white/10 bg-noche px-5 py-6 text-sm text-white/80 sm:-mx-10 sm:px-10 lg:-mx-16 lg:px-16">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
        <p>© EVI · Gestión comercial y punto de venta · Guatemala</p>
        <nav aria-label="Pie de página" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          {ENLACES_PIE.map((e) => (
            <a key={e.href} href={e.href} className="text-white/75 transition hover:text-white">
              {e.texto}
            </a>
          ))}
          <Link href={RUTA_LOGIN} className="font-semibold text-cielo-claro transition hover:text-white">
            Iniciar sesión
          </Link>
        </nav>
      </div>
    </footer>
  );
}

export function Cierre() {
  return (
    <section className="relative overflow-hidden bg-hero px-5 pt-20 text-center text-white sm:px-10 lg:px-16 lg:pt-28">
      <OndasAcceso />
      <h2 className="relative text-5xl font-bold leading-[0.92] tracking-tighter sm:text-7xl lg:text-8xl">
        Descanse. EVI<br />lleva la cuenta.
      </h2>
      <div className="relative mt-8 flex flex-wrap justify-center gap-2.5">
        <Link
          href={RUTA_REGISTRO}
          className="inline-flex h-12 items-center rounded-full bg-mint px-6 text-base font-semibold text-mint-ink transition hover:brightness-95"
        >
          Registrar mi empresa
        </Link>
        <Link
          href={RUTA_LOGIN}
          className="inline-flex h-12 items-center rounded-full bg-white/15 px-6 text-base font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/25"
        >
          Iniciar sesión
        </Link>
      </div>
      {/* El pie va después y tapa el borde de las patas. */}
      <Gatita pose="feliz" className="relative mx-auto -mb-10 mt-6 h-auto w-[88%] max-w-md sm:-mb-12" />
      <PiePagina />
    </section>
  );
}
