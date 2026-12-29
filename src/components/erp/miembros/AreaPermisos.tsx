/**
 * AreaPermisos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un área del negocio con sus permisos: se abre y se ve qué permite cada uno.
 *
 * POR QUÉ EXISTE: En una sola lista no se sabía a qué pantalla pertenecía cada permiso
 *            (dueño, 28-dic-2026).
 *
 * DEPENDE DE: lib/permisosEquipo.ts
 * USADO EN:   components/erp/miembros/HojaPermisosExtra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { AreaConPermisos, PermisoEnArea } from '@/lib/permisosEquipo';

interface AreaPermisosProps {
  area: AreaConPermisos;
  abierta: boolean;
  delRol: Set<string>;
  extra: Set<string>;
  guardando: string | null;
  onAlternar: () => void;
  onCambiar: (codigo: string, activo: boolean) => void;
}

function FilaPermiso({ p, fijo, activo, guardando, onCambiar }: { p: PermisoEnArea; fijo: boolean; activo: boolean; guardando: boolean; onCambiar: (activo: boolean) => void }) {
  const texto = (
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-medium text-dark">{p.titulo}</span>
      {p.permite && <span className="block text-sm text-muted">{p.permite}</span>}
    </span>
  );
  if (fijo) {
    return (
      <div className="flex min-h-11 items-start gap-3 px-3.5 py-2.5">
        <Check size={16} className="mt-0.5 flex-none text-mint-ink dark:text-mint-dark" aria-hidden />
        {texto}
        <span className="flex-none text-xs text-muted">Por su rol</span>
      </div>
    );
  }
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 px-3.5 py-2.5 hover:bg-light">
      <input type="checkbox" className="mt-0.5 size-4 flex-none accent-primary" checked={activo} aria-busy={guardando} onChange={(e) => onCambiar(e.target.checked)} />
      {texto}
    </label>
  );
}

export function AreaPermisos({ area, abierta, delRol, extra, guardando, onAlternar, onCambiar }: AreaPermisosProps) {
  const puede = area.permisos.filter((p) => delRol.has(p.codigo) || extra.has(p.codigo)).length;
  const total = area.permisos.length;
  return (
    <li className="overflow-hidden rounded-tile ring-1 ring-line">
      <button type="button" aria-expanded={abierta} onClick={onAlternar}
        className="flex min-h-12 w-full items-center gap-3 bg-surface px-3.5 py-2 text-left hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
        <span className="flex-1 text-sm font-semibold text-dark">{area.nombre}</span>
        <span className="tabular text-xs text-muted">{puede === 0 ? 'Sin acceso' : puede === total ? 'Todo' : `${puede} de ${total}`}</span>
        <ChevronDown size={16} className={cn('flex-none text-muted transition-transform', abierta && 'rotate-180')} aria-hidden />
      </button>
      {abierta && (
        <ul className="divide-y divide-line border-t border-line bg-surface">
          {area.permisos.map((p) => (
            <li key={p.codigo}>
              <FilaPermiso p={p} fijo={delRol.has(p.codigo)} activo={extra.has(p.codigo)} guardando={guardando === p.codigo} onCambiar={(a) => onCambiar(p.codigo, a)} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
