/**
 * PasosArranque.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tarjeta de la guía de inicio que muestra qué pasos
 *            lleva hechos una empresa nueva, destaca en azul el
 *            siguiente pendiente y desaparece cuando todos están listos.
 *
 * POR QUÉ EXISTE: Punto 64 de docs/ANTIGRAVITY_TAREAS.md (Idea 5 de
 *            Alegra): evita que una tienda recién creada caiga en el
 *            tablero sin saber por dónde empezar. Solo pinta props.
 *
 * DEPENDE DE: lib/cn.ts, lib/pasosArranque.ts (tipo PasoArranque)
 * USADO EN:   components/erp/guia/PantallaGuia.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRight, Check } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import type { PasoArranque } from '@/lib/pasosArranque';

interface PasosArranqueProps {
  pasos: readonly PasoArranque[];
}

function BarraAvance({ hechos, total }: { hechos: number; total: number }) {
  const porcentaje = total > 0 ? Math.round((hechos / total) * 100) : 0;
  return (
    <svg
      viewBox="0 0 100 6"
      preserveAspectRatio="none"
      role="progressbar"
      aria-label="Avance de configuración inicial"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={hechos}
      className="h-2 w-full overflow-hidden rounded-full"
    >
      <rect x={0} y={0} width={100} height={6} rx={3} className="fill-track" />
      {porcentaje > 0 && (
        <rect x={0} y={0} width={porcentaje} height={6} rx={3} className="fill-primary transition-all duration-300" />
      )}
    </svg>
  );
}

function InsigniaPaso({ numero, hecho, actual }: { numero: number; hecho: boolean; actual: boolean }) {
  if (hecho) {
    return (
      <span className="grid size-7 flex-none place-items-center rounded-full bg-mint-soft text-mint-dark" aria-hidden>
        <Check size={15} strokeWidth={2.25} />
      </span>
    );
  }
  return (
    <span
      className={cn(
        'tabular grid size-7 flex-none place-items-center rounded-full text-xs font-semibold',
        actual ? 'bg-primary text-white' : 'bg-track text-muted',
      )}
      aria-hidden
    >
      {numero}
    </span>
  );
}

function AccionesPaso({ paso, actual }: { paso: PasoArranque; actual: boolean }) {
  return (
    <div className="flex flex-none flex-col gap-2 sm:flex-row-reverse sm:items-center">
      <Link href={paso.href}
        className={cn('inline-flex min-h-11 flex-none items-center justify-center gap-1.5 rounded-tile px-3.5 text-sm font-medium transition-colors lg:h-10 lg:min-h-0',
          actual ? 'bg-primary text-white shadow-card hover:bg-primary-dark' : 'bg-surface text-muted ring-1 ring-line hover:bg-track hover:text-dark')}>
        <span>{paso.accion}</span>
        <ArrowRight size={15} aria-hidden />
      </Link>
      {actual && paso.otra && (
        <Link href={paso.otra.href} className="inline-flex min-h-11 items-center justify-center rounded-tile px-3 text-sm font-medium text-dark hover:bg-surface lg:h-10 lg:min-h-0">{paso.otra.texto}</Link>
      )}
    </div>
  );
}

function FilaPaso({ paso, numero, actual }: { paso: PasoArranque; numero: number; actual: boolean }) {
  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-tile p-3 transition-colors sm:flex-row sm:items-center sm:justify-between md:px-4 md:py-3.5',
        actual && 'bg-primary-soft ring-1 ring-primary/30',
        paso.hecho && 'bg-light/50',
        !paso.hecho && !actual && 'bg-light/60 ring-1 ring-line',
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <InsigniaPaso numero={numero} hecho={paso.hecho} actual={actual} />
        <div className="min-w-0 flex-1">
          <p className={cn('text-sm font-semibold', paso.hecho ? 'text-muted line-through' : 'text-dark')}>
            {paso.titulo}
          </p>
          <p className="mt-0.5 text-xs font-normal leading-snug text-muted">{paso.texto}</p>
        </div>
      </div>
      {!paso.hecho && <AccionesPaso paso={paso} actual={actual} />}
    </li>
  );
}

export function PasosArranque({ pasos }: PasosArranqueProps) {
  if (pasos.length === 0 || pasos.every((p) => p.hecho)) return null;
  const hechos = pasos.filter((p) => p.hecho).length;
  const primeroPendiente = pasos.findIndex((p) => !p.hecho);

  return (
    <section aria-labelledby="titulo-pasos-arranque" className="flex flex-col gap-3.5 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line md:p-5">
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="titulo-pasos-arranque" className="text-base font-semibold tracking-tight text-dark md:text-lg">
              Primeros pasos
            </h2>
            <p className="text-xs font-normal text-muted md:text-sm">
              Complete lo básico para comenzar a vender.
            </p>
          </div>
          <span className="tabular rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
            {hechos} de {pasos.length} completados
          </span>
        </div>
        <BarraAvance hechos={hechos} total={pasos.length} />
      </div>
      <ol className="flex flex-col gap-2">
        {pasos.map((paso, i) => (
          <FilaPaso key={paso.id} paso={paso} numero={i + 1} actual={i === primeroPendiente} />
        ))}
      </ol>
    </section>
  );
}
