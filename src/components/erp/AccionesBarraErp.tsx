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
import { MenuCrearErp } from './MenuCrearErp';

export function AccionesBarraErp({ compacta }: { compacta: boolean }) {
  const abrir = useBuscadorAbierto((s) => s.abrir);
  return (
    <div className={cn('relative mb-3 flex gap-2', compacta ? 'flex-col items-center' : 'items-center')}>
      <button type="button" onClick={abrir} aria-label="Buscar" title="Buscar (Ctrl K)"
        className={cn('flex h-9 items-center gap-2 rounded-tile bg-white/[0.08] text-sm text-white/55 transition-colors hover:bg-white/[0.14] hover:text-white',
          compacta ? 'w-9 justify-center' : 'min-w-0 flex-1 px-3')}>
        <Search size={16} aria-hidden />
        {!compacta && (
          <>
            <span className="flex-1 truncate text-left">Buscar</span>
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-white/55">Ctrl K</kbd>
          </>
        )}
      </button>
      {compacta ? (
        <button type="button" onClick={abrir} aria-label="Crear" title="Crear"
          className="grid h-9 w-9 place-items-center rounded-tile bg-white/[0.08] text-white/80 transition-colors hover:bg-white/[0.14] hover:text-white">
          <Plus size={18} strokeWidth={2} aria-hidden />
        </button>
      ) : <MenuCrearErp />}
    </div>
  );
}
