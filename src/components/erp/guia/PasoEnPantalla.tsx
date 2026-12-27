/**
 * PasoEnPantalla.tsx
 *
 * PROPÓSITO:  Franja con el paso de la guía que se completa en la pantalla abierta.
 * POR QUÉ EXISTE: Al salir de la Guía de inicio hacia «Crear producto» se perdía
 *             qué paso era y qué se pedía. Desaparece cuando el paso está hecho.
 * DEPENDE DE: hooks/useGuiaInicio.ts, lib/routes.ts
 * USADO EN:   components/erp/MarcoErp.tsx
 */
'use client';

import Link from 'next/link';
import { useGuiaInicio } from '@/hooks/useGuiaInicio';
import { RUTA_GUIA } from '@/lib/routes';

export function PasoEnPantalla({ companyId, href }: { companyId: string; href: string }) {
  const { pasos } = useGuiaInicio(companyId);
  const indice = pasos?.findIndex((p) => (p.href === href || p.otra?.href === href) && !p.hecho) ?? -1;
  const paso = pasos?.[indice];
  if (!pasos || !paso) return null;
  return (
    <div role="note" className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-tile bg-primary-soft px-3.5 py-2 text-sm ring-1 ring-primary/20 print:hidden">
      <span className="tabular flex-none text-xs font-semibold text-primary dark:text-dark">Paso {indice + 1} de {pasos.length}</span>
      <span className="min-w-0 flex-1 basis-52 text-dark"><span className="font-semibold">{paso.titulo}.</span> {paso.texto}</span>
      <Link href={RUTA_GUIA} className="inline-flex min-h-11 flex-none items-center font-semibold text-dark underline lg:min-h-0">Ver guía</Link>
    </div>
  );
}
