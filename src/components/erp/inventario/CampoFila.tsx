/**
 * CampoFila.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un campo con su etiqueta pequeña arriba, y la clase de los
 *            inputs y selects de las filas de inventario.
 *
 * POR QUÉ EXISTE: Las filas del inventario inicial y de ajustes, mermas
 *            y traslados se ven iguales; así no se copia el estilo.
 *
 * USADO EN:   components/erp/inventario/FilaInicial.tsx, FilaMovimiento.tsx
 * ---------------------------------------------------------------
 */
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export const CAMPO = 'h-11 w-full rounded-tile bg-light px-3 text-base lg:text-sm font-medium ring-1 ring-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

export function Campo({ etiqueta, children, className }: { etiqueta: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-1', className)}>
      <span className="text-xs font-medium uppercase tracking-wide text-muted">{etiqueta}</span>
      {children}
    </label>
  );
}
