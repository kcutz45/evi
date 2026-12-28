/**
 * ModuloGuia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un módulo en la guía: qué es, sus pantallas (con enlace) y
 *            cómo se hace cada cosa, en pasos que se despliegan.
 *
 * POR QUÉ EXISTE: «Dónde está» y «cómo se hace» juntos, para no buscar en
 *            dos listas (dueño, 27-dic-2026).
 *
 * DEPENDE DE: lib/mapaGuia.ts, lib/ayudaTemas.ts
 * USADO EN:   components/erp/guia/MapaGuia.tsx
 * ---------------------------------------------------------------
 */
import { ArrowRight, ChevronDown, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { TemaAyuda } from '@/lib/ayudaTemas';
import type { ModuloMapa, PantallaMapa } from '@/lib/mapaGuia';

const FOCO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary';

function Tema({ t }: { t: TemaAyuda }) {
  return (
    <li>
      <details className="group">
        <summary className={`flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2.5 transition-colors hover:bg-track ${FOCO} [&::-webkit-details-marker]:hidden`}>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-dark">{t.titulo}</span><span className="block text-xs text-muted">{t.que}</span></span>
          <ChevronDown size={17} className="flex-none text-muted transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="flex flex-col gap-3 px-4 pb-4 pt-1">
          <ol className="flex flex-col gap-2 text-sm">
            {t.pasos.map((p, i) => (
              <li key={p} className="flex items-start gap-2.5"><span className="tabular grid size-6 flex-none place-items-center rounded-full bg-primary-soft text-xs font-semibold" aria-hidden>{i + 1}</span><span className="min-w-0 pt-0.5">{p}</span></li>
            ))}
          </ol>
          <Link href={t.href} className={`inline-flex min-h-11 w-fit items-center gap-1.5 rounded-tile px-3.5 text-sm font-semibold text-primary ring-1 ring-line hover:bg-track dark:text-dark lg:min-h-9 ${FOCO}`}>{t.accion} <ArrowRight size={15} aria-hidden /></Link>
        </div>
      </details>
    </li>
  );
}

function Pantalla({ p }: { p: PantallaMapa }) {
  return (
    <li>
      <Link href={p.href} className={`flex min-h-12 items-center gap-3 px-4 py-2 transition-colors hover:bg-track ${FOCO}`}>
        <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-dark">{p.label}</span>{p.que && <span className="block text-xs text-muted">{p.que}</span>}</span>
        <ChevronRight size={16} className="flex-none text-muted" aria-hidden />
      </Link>
    </li>
  );
}

const TITULO = 'px-4 pb-1 pt-3 text-xs font-medium text-muted';

export function ModuloGuia({ m }: { m: ModuloMapa }) {
  return (
    <section id={`guia-${m.id}`} aria-labelledby={`guia-${m.id}-titulo`} className="scroll-mt-20 overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3.5">
        <span className="grid size-10 flex-none place-items-center rounded-tile bg-primary-soft text-primary dark:text-dark" aria-hidden><m.Icon size={19} strokeWidth={1.75} /></span>
        <div className="min-w-0"><h3 id={`guia-${m.id}-titulo`} className="text-base font-semibold leading-tight">{m.label}</h3><p className="mt-0.5 text-sm text-muted">{m.que}</p></div>
      </header>
      <div className="grid divide-y divide-line lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:divide-x lg:divide-y-0">
        <div className="pb-2"><p className={TITULO}>Dónde está</p><ul>{m.pantallas.map((p) => <Pantalla key={p.href} p={p} />)}</ul></div>
        {m.temas.length > 0 && <div className="pb-2"><p className={TITULO}>Cómo se hace</p><ul>{m.temas.map((t) => <Tema key={t.id} t={t} />)}</ul></div>}
      </div>
    </section>
  );
}
