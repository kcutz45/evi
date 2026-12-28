/**
 * AvisoGuia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: En el Panel, una sola línea con el siguiente paso de la
 *            guía de inicio. Desaparece al completarla.
 *
 * POR QUÉ EXISTE: Una empresa nueva no debe caer en un tablero vacío sin
 *            saber qué sigue; el Panel tampoco debe saturarse. Si el
 *            avance no carga, no se muestra: no es indispensable.
 *
 * DEPENDE DE: hooks/useGuiaInicio.ts, lib/routes.ts
 * USADO EN:   app/(erp)/panel/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { PasoArranque } from '@/lib/pasosArranque';
import { RUTA_GUIA } from '@/lib/routes';

export function AvisoGuia({ pasos }: { pasos: PasoArranque[] | null }) {
  const siguiente = pasos?.find((p) => !p.hecho);
  if (!pasos || !siguiente) return null;
  const hechos = pasos.filter((p) => p.hecho).length;
  return (
    <Link href={RUTA_GUIA} className="mb-3 flex min-h-11 items-center gap-2.5 rounded-card bg-primary-soft px-3 py-1.5 md:gap-3 md:px-4 md:py-2.5 text-sm ring-1 ring-primary/20 transition-colors hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-safe:animate-sube">
      <span className="tabular flex-none rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-white">{hechos}/{pasos.length}</span>
      <span className="min-w-0 flex-1 truncate"><span className="text-muted">Siguiente<span className="hidden md:inline"> paso</span>: </span><span className="font-semibold text-dark">{siguiente.titulo}</span></span>
      <ArrowRight size={17} className="flex-none text-primary dark:text-dark" aria-hidden />
    </Link>
  );
}
