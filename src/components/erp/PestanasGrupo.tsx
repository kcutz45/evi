/**
 * PestanasGrupo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestañas del celular con las pantallas de un mismo grupo del menú.
 *
 * POR QUÉ EXISTE: Productos y Proveedores tienen varias pantallas y en el teléfono el menú lateral no se ve.
 *
 * DEPENDE DE: hooks/useAccesoErp.ts, gruposNavErp.ts
 * USADO EN:   productos/PestanasProductos.tsx, compras/PestanasProveedores.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { cn } from '@/lib/cn';
import type { SubEntradaNav } from './gruposNavErp';

export function PestanasGrupo({ etiqueta, pantallas }: { etiqueta: string; pantallas: SubEntradaNav[] }) {
  const pathname = usePathname();
  const puede = useAccesoErp();
  const visibles = pantallas.filter((x) => puede(x.href));
  if (visibles.length < 2) return null;
  return (
    <nav aria-label={etiqueta} className="sin-barra flex w-full gap-0.5 sm:gap-1 overflow-x-auto rounded-card bg-surface p-1 shadow-card ring-1 ring-line lg:hidden print:hidden">
      {visibles.map((x) => (
        <Link key={x.href} href={x.href} aria-current={pathname === x.href ? 'page' : undefined}
          className={cn('inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-tile px-1.5 text-[0.8125rem] font-medium sm:px-3 sm:text-sm transition-colors',
            pathname === x.href ? 'bg-primary-soft font-semibold text-primary dark:text-dark' : 'text-muted hover:bg-track hover:text-dark')}>
          {x.label}
        </Link>
      ))}
    </nav>
  );
}
