/**
 * SelectorVista.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Dos botones para ver una pantalla en lista o en
 *            cuadrícula. El activo queda oscuro.
 *
 * POR QUÉ EXISTE: Cada usuario elige cómo lee mejor; la elección la
 *            recuerda hooks/useVista.ts.
 *
 * USADO EN:   components/erp/productos/ListaProductos.tsx,
 *             components/erp/categorias/Categorias.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { LayoutGrid, List, type LucideIcon } from 'lucide-react';
import type { Vista } from '@/hooks/useVista';
import { cn } from '@/lib/cn';

const OPCIONES: { valor: Vista; texto: string; Icon: LucideIcon }[] = [
  { valor: 'lista', texto: 'Lista', Icon: List },
  { valor: 'cuadricula', texto: 'Cuadrícula', Icon: LayoutGrid },
];

export function SelectorVista({ vista, onCambiar }: { vista: Vista; onCambiar: (v: Vista) => void }) {
  return (
    <div role="radiogroup" aria-label="Cómo ver" className="inline-flex flex-none gap-1 rounded-tile bg-track p-1 ring-1 ring-line">
      {OPCIONES.map(({ valor, texto, Icon }) => (
        <button key={valor} type="button" role="radio" aria-checked={vista === valor} onClick={() => onCambiar(valor)}
          title={texto}
          className={cn('inline-flex min-h-11 items-center gap-1.5 rounded-[8px] px-3 text-xs transition-colors md:min-h-8',
            vista === valor ? 'bg-surface font-medium text-dark shadow-card ring-1 ring-line' : 'font-normal text-muted hover:text-dark')}>
          <Icon size={15} strokeWidth={1.75} aria-hidden /> <span className="hidden sm:inline">{texto}</span>
        </button>
      ))}
    </div>
  );
}
