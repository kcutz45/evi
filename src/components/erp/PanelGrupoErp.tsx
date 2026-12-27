/**
 * PanelGrupoErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Segunda barra: con la barra lateral achicada, muestra aparte
 *            las pantallas del módulo elegido.
 *
 * POR QUÉ EXISTE: Achicada, un módulo solo llevaba a su primera pantalla y
 *            las demás no se veían. El dueño pidió separar las barras
 *            (27-dic-2026). Flota sobre el contenido: no le quita espacio.
 *
 * DEPENDE DE: components/erp/gruposNavErp.ts
 * USADO EN:   components/erp/BarraErp.tsx
 * ---------------------------------------------------------------
 */
import Link from 'next/link';
import { cn } from '@/lib/cn';
import type { EntradaNav } from './gruposNavErp';

interface PanelGrupoProps { grupo: EntradaNav; activo: string | undefined; onCerrar: () => void }

export function PanelGrupoErp({ grupo, activo, onCerrar }: PanelGrupoProps) {
  return (
    <section aria-label={`Pantallas de ${grupo.label}`}
      className="absolute left-full top-3 z-40 ml-2 w-60 rounded-sheet bg-surface p-3 shadow-float ring-1 ring-line motion-safe:animate-pop">
      <h2 className="flex items-center gap-2 px-2 pb-2 pt-1 text-sm font-semibold text-dark">
        <grupo.Icon size={17} strokeWidth={1.75} aria-hidden /> {grupo.label}
      </h2>
      <ul className="flex flex-col gap-1">
        {grupo.hijos?.map((h) => (
          <li key={h.href}>
            <Link href={h.href} onClick={onCerrar} aria-current={h.href === activo ? 'page' : undefined}
              className={cn('flex min-h-10 items-center rounded-tile px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                h.href === activo ? 'bg-primary-soft font-semibold text-primary dark:text-dark' : 'font-medium text-muted hover:bg-track hover:text-dark')}>
              {h.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
