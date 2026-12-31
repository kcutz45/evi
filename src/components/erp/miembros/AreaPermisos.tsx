/**
 * AreaPermisos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un área del negocio con sus permisos: se abre, se ve qué permite cada uno
 *            y se elige según su puesto, permitido o quitado.
 *
 * POR QUÉ EXISTE: En una sola lista no se sabía a qué pantalla pertenecía cada permiso
 *            (dueño, 28-dic-2026).
 *
 * DEPENDE DE: lib/permisosEquipo.ts
 * USADO EN:   components/erp/miembros/HojaPermisos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, ChevronDown, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { esModo, modoDe, sigueViendoPor, type AreaConPermisos, type ModoPermiso, type PermisoEnArea, type PermisosPersona } from '@/lib/permisosEquipo';

interface FilaPermisoProps {
  p: PermisoEnArea;
  persona: PermisosPersona;
  guardando: boolean;
  onCambiar: (modo: ModoPermiso) => void;
}

function FilaPermiso({ p, persona, guardando, onCambiar }: FilaPermisoProps) {
  const puede = persona.efectivos.has(p.codigo);
  const modo = modoDe(p.codigo, persona);
  const otros = sigueViendoPor(p.codigo, persona.efectivos);
  const Icono = puede ? Check : X;
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-3.5 py-2.5 sm:grid-cols-[auto_minmax(0,1fr)_13.5rem]">
      <Icono size={16} role="img" aria-label={puede ? 'Puede' : 'No puede'}
        className={cn('mt-0.5 flex-none self-start', puede ? 'text-mint-ink dark:text-mint-dark' : 'text-muted')} />
      <span className="min-w-0">
        <span className={cn('block text-sm font-medium', puede ? 'text-dark' : 'text-muted')}>{p.titulo}</span>
        {p.permite && <span className="block text-sm text-muted">{p.permite}</span>}
        {otros.length > 0 && <span className="mt-1 block text-sm font-medium text-gold-ink">Lo sigue viendo por: {otros.join(', ')}.</span>}
      </span>
      <select aria-label={p.titulo} aria-busy={guardando} value={modo} onChange={(e) => { if (esModo(e.target.value)) onCambiar(e.target.value); }}
        className={cn('col-start-2 h-11 w-full rounded-tile px-2.5 text-base text-dark outline-none ring-1 focus:ring-2 focus:ring-fuerte sm:col-start-3 lg:h-9 lg:text-sm',
          modo === 'rol' ? 'bg-surface ring-line' : 'bg-primary-soft font-semibold ring-primary/30')}>
        <option value="rol">Según su puesto: {persona.delRol.has(p.codigo) ? 'sí' : 'no'}</option>
        <option value="permitido">Permitido</option>
        <option value="quitado">Quitado</option>
      </select>
    </li>
  );
}

interface AreaPermisosProps {
  area: AreaConPermisos;
  abierta: boolean;
  persona: PermisosPersona;
  guardando: string | null;
  onAlternar: () => void;
  onCambiar: (codigo: string, modo: ModoPermiso) => void;
}

export function AreaPermisos({ area, abierta, persona, guardando, onAlternar, onCambiar }: AreaPermisosProps) {
  const puede = area.permisos.filter((p) => persona.efectivos.has(p.codigo)).length;
  const ajustados = area.permisos.filter((p) => modoDe(p.codigo, persona) !== 'rol').length;
  const total = area.permisos.length;
  return (
    <li className="overflow-hidden rounded-tile ring-1 ring-line">
      <button type="button" aria-expanded={abierta} onClick={onAlternar}
        className="flex min-h-12 w-full items-center gap-3 bg-surface px-3.5 py-2 text-left hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
        <span className="flex-1 text-sm font-semibold text-dark">{area.nombre}</span>
        {ajustados > 0 && <span className="text-xs font-semibold text-primary dark:text-dark">{ajustados} ajustado{ajustados === 1 ? '' : 's'}</span>}
        <span className="tabular text-xs text-muted">{puede === 0 ? 'Sin acceso' : puede === total ? 'Todo' : `${puede} de ${total}`}</span>
        <ChevronDown size={16} className={cn('flex-none text-muted transition-transform', abierta && 'rotate-180')} aria-hidden />
      </button>
      {abierta && (
        <ul className="divide-y divide-line border-t border-line bg-surface">
          {area.permisos.map((p) => (
            <FilaPermiso key={p.codigo} p={p} persona={persona} guardando={guardando === p.codigo} onCambiar={(m) => onCambiar(p.codigo, m)} />
          ))}
        </ul>
      )}
    </li>
  );
}
