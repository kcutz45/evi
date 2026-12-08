/**
 * GruposCategoria.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pinta una lista dividida por categoría y subcategoría
 *            ("Bebidas" → "Gaseosas"), con cuántos hay en cada una, y el
 *            botón para prender o apagar esa división.
 *
 * POR QUÉ EXISTE: Con muchos productos se recorre por pasillo, como en
 *            la tienda. Lo usan Inventario y Productos: cada uno dice
 *            cómo se pinta cada elemento.
 *
 * DEPENDE DE: lib/categorias.ts (agruparPorCategoria)
 * USADO EN:   components/erp/inventario/ListaInventario.tsx,
 *             components/erp/productos/ListaProductos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { FolderTree } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { GrupoCategoria } from '@/lib/categorias';

interface GruposCategoriaProps<T> {
  grupos: GrupoCategoria<T>[];
  // Clases de cada lista (lista o cuadrícula).
  clase: string;
  pintar: (item: T, indice: number) => ReactNode;
}

export function GruposCategoria<T>({ grupos, clase, pintar }: GruposCategoriaProps<T>) {
  return (
    <div className="flex flex-col gap-7">
      {grupos.map((g) => (
        <section key={g.id} aria-label={g.nombre} className="flex flex-col gap-3">
          <h2 className="flex items-baseline gap-2 border-b border-line pb-2 text-lg font-semibold">
            {g.nombre} <span className="text-sm font-medium text-muted">{g.total}</span>
          </h2>
          {g.subgrupos.map((s) => (
            <div key={s.id} className="flex flex-col gap-2">
              {s.nombre && <h3 className="text-sm font-semibold text-muted">{s.nombre} · {s.items.length}</h3>}
              <ul className={clase}>{s.items.map((item, i) => pintar(item, i))}</ul>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

export function BotonAgrupar({ activo, onCambiar }: { activo: boolean; onCambiar: (a: boolean) => void }) {
  return (
    <button type="button" aria-pressed={activo} onClick={() => onCambiar(!activo)} title="Dividir por categoría"
      className={cn('inline-flex min-h-11 flex-none items-center gap-1.5 rounded-tile px-3 text-xs font-medium ring-1 transition-colors md:min-h-10',
        activo ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line hover:text-dark')}>
      <FolderTree size={15} aria-hidden /> <span className="hidden sm:inline">Por categoría</span>
    </button>
  );
}
