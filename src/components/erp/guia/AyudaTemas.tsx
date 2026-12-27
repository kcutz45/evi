/**
 * AyudaTemas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lista de temas de ayuda; al tocar uno se ven sus pasos y el
 *            botón que lleva a la pantalla.
 *
 * POR QUÉ EXISTE: La guía sirve al empezar; la ayuda, siempre.
 *
 * DEPENDE DE: lib/ayudaTemas.ts, hooks/useAccesoErp.ts
 * USADO EN:   components/erp/guia/PantallaGuia.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRight, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { TEMAS_AYUDA, type TemaAyuda } from '@/lib/ayudaTemas';

function Tema({ t }: { t: TemaAyuda }) {
  return (
    <li>
      <details className="group rounded-card bg-surface shadow-card ring-1 ring-line">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-card px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-dark">{t.titulo}</span><span className="block text-xs text-muted">{t.que}</span></span>
          <ChevronDown size={17} className="flex-none text-muted transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="flex flex-col gap-3 px-4 pb-4">
          <ol className="flex flex-col gap-2 text-sm">
            {t.pasos.map((p, i) => (
              <li key={p} className="flex items-start gap-2.5"><span className="tabular grid size-6 flex-none place-items-center rounded-full bg-primary-soft text-xs font-semibold" aria-hidden>{i + 1}</span><span className="min-w-0 pt-0.5">{p}</span></li>
            ))}
          </ol>
          <Link href={t.href} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-tile px-3.5 text-sm font-semibold text-primary ring-1 ring-line hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark lg:min-h-9">{t.accion} <ArrowRight size={15} aria-hidden /></Link>
        </div>
      </details>
    </li>
  );
}

export function AyudaTemas() {
  const puede = useAccesoErp();
  const temas = TEMAS_AYUDA.filter((t) => puede(t.href));
  return (
    <section aria-labelledby="ayuda-temas">
      <h2 id="ayuda-temas" className="mb-2.5 text-lg font-semibold tracking-tight">¿Cómo se hace?</h2>
      <ul className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">{temas.map((t) => <Tema key={t.id} t={t} />)}</ul>
    </section>
  );
}
