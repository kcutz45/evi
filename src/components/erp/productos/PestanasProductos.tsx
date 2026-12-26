/**
 * PestanasProductos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestañas entre Productos, Combos, Listas de precios, Categorías y Etiquetas, solo en celular y tablet.
 *
 * POR QUÉ EXISTE: En la computadora ya están en la barra lateral y no se repiten; en el celular el menú queda escondido.
 *
 * DEPENDE DE: gruposNavErp.ts, hooks/useAccesoErp.ts
 * USADO EN:   productos/ListaProductos, combos/PantallaCombos, precios/ListasPrecios, categorias/Categorias, etiquetas/Etiquetas
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { cn } from '@/lib/cn';
import { PANTALLAS_PRODUCTOS } from '../gruposNavErp';

export function PestanasProductos() {
  const pathname = usePathname();
  const puede = useAccesoErp();
  const visibles = PANTALLAS_PRODUCTOS.filter((x) => puede(x.href));
  if (visibles.length < 2) return null;
  return (
    <nav aria-label="Secciones de productos" className="sin-barra flex w-full gap-1 overflow-x-auto rounded-card bg-surface p-1 shadow-card ring-1 ring-line lg:hidden print:hidden">
      {visibles.map((x) => (
        <Link key={x.href} href={x.href} aria-current={pathname === x.href ? 'page' : undefined}
          className={cn('inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-tile px-3 text-sm font-medium transition-colors',
            pathname === x.href ? 'bg-primary-soft font-semibold text-primary dark:text-dark' : 'text-muted hover:bg-track hover:text-dark')}>
          {x.label}
        </Link>
      ))}
    </nav>
  );
}
