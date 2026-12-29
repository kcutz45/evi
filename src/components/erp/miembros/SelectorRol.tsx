/**
 * SelectorRol.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Elegir qué va a hacer la persona (cajero, vendedor…), con
 *            la descripción de cada rol.
 *
 * POR QUÉ EXISTE: Lo usan las dos formas de agregar (correo, o teléfono
 *            y PIN); así se ve igual en las dos.
 *
 * DEPENDE DE: lib/cn.ts, types/miembros.ts
 * USADO EN:   components/erp/miembros/HojaAgregarMiembro.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { cn } from '@/lib/cn';
import type { RolDisponible } from '@/types/miembros';

interface SelectorRolProps {
  roles: RolDisponible[];
  valor: string;
  onCambiar: (codigo: string) => void;
}

export function SelectorRol({ roles, valor, onCambiar }: SelectorRolProps) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium text-muted">Rol en la empresa</legend>
      {roles.map((r) => (
        <label key={r.codigo} className={cn('flex min-h-11 cursor-pointer items-start gap-3 rounded-tile px-3 py-2.5 ring-1',
          valor === r.codigo ? 'bg-primary-soft ring-primary' : 'bg-surface ring-line hover:bg-light')}>
          <input type="radio" name="rol" value={r.codigo} checked={valor === r.codigo} onChange={() => onCambiar(r.codigo)} className="mt-1 accent-primary" />
          <span className="flex flex-col">
            <span className="font-semibold text-dark">{r.nombre}</span>
            {r.descripcion && <span className="text-xs text-muted">{r.descripcion}</span>}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
