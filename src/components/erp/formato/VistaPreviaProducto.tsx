/**
 * VistaPreviaProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Franja «Así se guardará» con el nombre, la marca y el código.
 *
 * POR QUÉ EXISTE: Quien escribe en mayúsculas ve de inmediato cómo queda, sin
 *            esperar a encontrarlo en la lista (dueño, 27-dic-2026).
 *
 * DEPENDE DE: lib/formatoDatos.ts (tipo)
 * USADO EN:   components/erp/productos/PasoQueEs.tsx
 * ---------------------------------------------------------------
 */
import type { VistaPreviaProducto as Vista } from '@/lib/formatoDatos';

export function VistaPreviaProducto({ vista }: { vista: Vista }) {
  if (!vista.nombre) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-tile bg-primary-soft px-4 py-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted">Así se guardará</p>
        <p className="break-words font-semibold text-dark">{vista.nombre}</p>
        {vista.marca && <p className="break-words text-sm text-muted">{vista.marca}</p>}
      </div>
      {vista.codigo && <p className="font-mono text-sm font-semibold text-dark">{vista.codigo}</p>}
    </div>
  );
}
