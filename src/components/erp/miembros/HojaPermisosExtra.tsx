/**
 * HojaPermisosExtra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Además de su rol, darle a una persona permisos sueltos
 *            (anular ventas, cobrar a clientes…). Cada casilla se guarda
 *            al tocarla.
 *
 * POR QUÉ EXISTE: Decidido con el dueño: a un cajero se le pueden sumar
 *            algunos permisos sin cambiarle el rol (37_personal_pin.sql).
 *            Lo que su rol ya trae se ve marcado y no se puede tocar.
 *
 * DEPENDE DE: components/ui (Hoja, Button), lib/miembros.ts, types/miembros.ts
 * USADO EN:   components/erp/miembros/PantallaMiembros.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { cn } from '@/lib/cn';
import { permisosDeSusRoles } from '@/lib/miembros';
import type { Miembro, PermisoDisponible, RolDisponible } from '@/types/miembros';

interface HojaPermisosExtraProps {
  miembro: Miembro;
  roles: RolDisponible[];
  permisos: PermisoDisponible[];
  onCambiar: (permiso: string, activo: boolean) => Promise<string | null>;
  onCerrar: () => void;
}

export function HojaPermisosExtra({ miembro, roles, permisos, onCambiar, onCerrar }: HojaPermisosExtraProps) {
  const [error, setError] = useState<string | null>(null);
  // Solo se frena la casilla que se está guardando: las demás siguen usables con teclado.
  const [guardando, setGuardando] = useState<string | null>(null);
  const delRol = permisosDeSusRoles(miembro, roles);
  const extra = new Set(miembro.permisosExtra);
  const cambiar = async (codigo: string, activo: boolean) => {
    if (guardando) return;
    setGuardando(codigo);
    setError(await onCambiar(codigo, activo));
    setGuardando(null);
  };
  return (
    <Hoja titulo={`Permisos de ${miembro.nombre || 'esta persona'}`} onCerrar={onCerrar}
      subtitulo="Marque lo que puede hacer además de su rol. «Cuadrar caja» o «Ver reportes» le dejan ver los totales de la caja.">
      <ul className="flex flex-col gap-2">
        {permisos.map((p) => {
          const fijo = delRol.has(p.codigo);
          return (
            <li key={p.codigo}>
              <label className={cn('flex min-h-11 items-center gap-3 rounded-tile px-3 py-2 ring-1',
                fijo ? 'bg-light text-muted ring-line' : 'cursor-pointer bg-surface ring-line hover:bg-light')}>
                <input type="checkbox" className="size-4 accent-primary" checked={fijo || extra.has(p.codigo)}
                  disabled={fijo} aria-busy={guardando === p.codigo} onChange={(e) => void cambiar(p.codigo, e.target.checked)} />
                <span className="flex-1 text-sm font-medium text-dark">{p.descripcion}</span>
                {fijo && <span className="text-xs text-muted">Ya lo trae su rol</span>}
              </label>
            </li>
          );
        })}
      </ul>
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex justify-end border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6"><Button type="button" variant="primary" onClick={onCerrar}>Listo</Button></div>
    </Hoja>
  );
}
