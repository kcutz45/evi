/**
 * AvisoFormato.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una línea que pide elegir cómo se guardan los datos. Desaparece
 *            al elegir.
 *
 * POR QUÉ EXISTE: La empresa debe decidirlo antes de llenar su catálogo, no
 *            descubrirlo después en el menú (dueño, 27-dic-2026).
 *
 * DEPENDE DE: hooks/useFormatoDatos.ts, lib/routes.ts
 * USADO EN:   app/(erp)/guia/page.tsx, app/(erp)/productos/nuevo/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRight, CaseSensitive } from 'lucide-react';
import Link from 'next/link';
import type { FormatoDatos } from '@/lib/formatoDatos';
import { RUTA_FORMATO_DATOS } from '@/lib/routes';

export function AvisoFormato({ formato }: { formato: FormatoDatos | null }) {
  if (!formato || formato.nombres) return null;
  return (
    <Link href={RUTA_FORMATO_DATOS} className="mb-3 flex min-h-12 items-center gap-3 rounded-card bg-primary-soft px-4 py-2.5 text-sm ring-1 ring-primary/20 transition-colors hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <CaseSensitive size={20} className="flex-none text-primary dark:text-dark" aria-hidden />
      <span className="min-w-0 flex-1 font-semibold text-dark">Elija cómo se guardan los nombres y los códigos</span>
      <ArrowRight size={17} className="flex-none text-primary dark:text-dark" aria-hidden />
    </Link>
  );
}
