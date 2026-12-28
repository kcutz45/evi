/**
 * MarcoBloquePanel.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Envoltorio común de cada bloque: título, qué se está viendo y
 *            un único enlace «Ver todo ›».
 *
 * POR QUÉ EXISTE: Mantiene un ritmo visual uniforme entre el Dashboard,
 *            Compras y Reportes. Solo pinta; mover, agrandar o quitar un
 *            widget es de widgets/CuadriculaWidgets.tsx.
 *
 * DEPENDE DE: lib/cn.ts, lucide-react, next/link
 * USADO EN:   components/erp/panel/*, compras/inicio, reportes/negocio
 * ---------------------------------------------------------------
 */
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

interface MarcoBloquePanelProps {
  id?: string;
  titulo: string;
  // Qué se está viendo, en una línea.
  detalle?: string;
  nombreAccesible?: string;
  enlace?: { href: string; texto?: string };
  // Un botón propio del bloque, junto al título.
  accion?: ReactNode;
  children: ReactNode;
}

export function MarcoBloquePanel({ id, titulo, detalle, nombreAccesible, enlace, accion, children }: MarcoBloquePanelProps) {
  return (
    <section id={id} aria-label={nombreAccesible ?? titulo} className="flex h-full min-w-0 flex-col gap-3 rounded-sheet bg-surface p-3.5 ring-1 ring-line md:gap-4 md:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-dark md:text-lg">{titulo}</h2>
          {detalle && <p className="tabular text-xs text-muted">{detalle}</p>}
        </div>
        <div className="-mr-2 -mt-2 flex flex-none items-center gap-2">
          {accion}
          {enlace && (
            <Link href={enlace.href} className="inline-flex min-h-11 items-center gap-0.5 rounded-tile px-2 text-xs font-medium text-muted transition-colors hover:bg-light hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-9">
              {enlace.texto ?? 'Ver todo'} <ChevronRight size={14} aria-hidden />
            </Link>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}
