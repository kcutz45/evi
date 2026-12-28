/**
 * AccionesBarraErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Fila de arriba de la barra lateral del ERP: botón que abre
 *            el buscador global (con su atajo Ctrl K a la vista) y el «+»
 *            de crear rápido.
 *
 * POR QUÉ EXISTE: En Alegra la búsqueda y el «+» están siempre a mano;
 *            aquí van arriba del menú para que se vean antes que los
 *            módulos. En la barra compacta no cabe el menú: el «+» abre el
 *            buscador, que vacío muestra primero las acciones de crear.
 *
 * DEPENDE DE: hooks/useBuscadorAbierto.ts, components/erp/MenuCrearErp.tsx
 * USADO EN:   components/erp/BarraErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus, Search } from 'lucide-react';
import { useBuscadorAbierto } from '@/hooks/useBuscadorAbierto';
import { cn } from '@/lib/cn';
import type { VinculadorGlobo } from './GloboBarraErp';
import { MenuCrearErp } from './MenuCrearErp';

export function AccionesBarraErp({ compacta, vincularGlobo }: { compacta: boolean; vincularGlobo?: VinculadorGlobo }) {
  const abrir = useBuscadorAbierto((s) => s.abrir);
  const globoBuscar = compacta && vincularGlobo ? vincularGlobo({ titulo: 'Buscar', descripcion: 'Buscar o crear rápido', atajo: 'Ctrl K' }) : undefined;
  const globoCrear = compacta && vincularGlobo ? vincularGlobo({ titulo: 'Crear', descripcion: 'Nuevo registro rápido' }) : undefined;
  return (
    <div className={cn('relative mb-3 flex flex-none gap-2', compacta ? 'flex-col items-center' : 'items-center')}>
      <button type="button" onClick={abrir} aria-label="Buscar" title={globoBuscar ? undefined : 'Buscar (Ctrl K)'} {...globoBuscar}
        className={cn('flex h-9 items-center gap-2 rounded-tile bg-surface text-sm text-muted ring-1 ring-line transition-colors hover:bg-track hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
          compacta ? 'w-9 justify-center' : 'min-w-0 flex-1 px-3')}>
        <Search size={16} aria-hidden />
        {!compacta && (
          <>
            <span className="flex-1 truncate text-left">Buscar</span>
            <kbd className="rounded bg-light px-1.5 py-0.5 text-xs text-muted ring-1 ring-line">Ctrl K</kbd>
          </>
        )}
      </button>
      {compacta ? (
        <button type="button" onClick={abrir} aria-label="Crear" title={globoCrear ? undefined : 'Crear'} {...globoCrear}
          className="grid size-9 place-items-center rounded-tile bg-surface text-dark ring-1 ring-line transition-colors hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <Plus size={18} strokeWidth={2} aria-hidden />
        </button>
      ) : <MenuCrearErp />}
    </div>
  );
}
