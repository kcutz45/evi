/**
 * ChipsUbicacion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Elegir una ubicación (Tienda, Bodega…) con botones.
 *
 * POR QUÉ EXISTE: Con dos o tres ubicaciones, un toque es más claro que
 *            una lista desplegable. Se usa para "dónde está", "de dónde
 *            sale" y "a dónde va".
 *
 * USADO EN:   components/erp/inventario/InventarioInicial.tsx,
 *             components/erp/inventario/MovimientoInventario.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { cn } from '@/lib/cn';
import type { Ubicacion } from '@/types/inventario';

interface ChipsUbicacionProps {
  etiqueta: string;
  ubicaciones: Ubicacion[];
  elegida: string;
  onElegir: (id: string) => void;
  // Una que no se puede elegir (el origen, cuando se elige el destino).
  excepto?: string;
}

export function ChipsUbicacion({ etiqueta, ubicaciones, elegida, onElegir, excepto }: ChipsUbicacionProps) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={etiqueta}>
      <span className="text-sm font-medium text-muted">{etiqueta}</span>
      {ubicaciones.map((u) => (
        <button key={u.id} type="button" aria-pressed={elegida === u.id} disabled={u.id === excepto} onClick={() => onElegir(u.id)}
          className={cn('min-h-11 rounded-tile px-4 text-sm font-semibold ring-1 disabled:opacity-40 lg:h-10 lg:min-h-0',
            elegida === u.id ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line hover:text-dark')}>
          {u.nombre}
        </button>
      ))}
    </div>
  );
}
