/**
 * TarjetaMiembro.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una persona del equipo: nombre, correo y sus roles, cada
 *            uno con su botón para desactivarlo o reactivarlo.
 *
 * POR QUÉ EXISTE: Quitarle el acceso a un cajero que se fue tiene que
 *            ser un toque, pero con «¿Seguro?» para no hacerlo sin querer.
 *            Nada se borra: queda en la bitácora.
 *
 * DEPENDE DE: lib/miembros.ts, types/miembros.ts
 * USADO EN:   components/erp/miembros/PantallaMiembros.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { UserRound } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { estaActivo } from '@/lib/miembros';
import type { Miembro, RolDeMiembro } from '@/types/miembros';

interface TarjetaMiembroProps {
  miembro: Miembro;
  nombreRol: (codigo: string) => string;
  onCambiar: (rol: string, activo: boolean) => void;
}

const CHIP = 'inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium ring-1 md:min-h-9';

function RolChip({ rol, nombre, propio, onCambiar }: { rol: RolDeMiembro; nombre: string; propio: boolean; onCambiar: (activo: boolean) => void }) {
  const [seguro, setSeguro] = useState(false);
  const activo = estaActivo([rol]);
  // Nadie se quita a sí mismo el rol de Dueño (también lo frena la base).
  const fijo = propio && rol.codigo === 'dueno';
  if (seguro) {
    return (
      <span className={cn(CHIP, 'bg-gold-soft text-gold-ink ring-gold-dark/25')}>
        ¿Quitar {nombre}?
        <button type="button" onClick={() => { setSeguro(false); onCambiar(false); }} className="min-h-9 rounded-full bg-gold px-3 font-semibold text-carbon">Sí</button>
        <button type="button" autoFocus onClick={() => setSeguro(false)} className="min-h-9 px-2 text-gold-ink">No</button>
      </span>
    );
  }
  return (
    <span className={cn(CHIP, activo ? 'bg-mint-soft text-mint-ink ring-mint-dark/20 dark:text-mint-dark' : 'bg-light text-muted ring-line')}>
      {nombre}{!activo && ' · sin acceso'}
      {!fijo && (
        <button type="button" onClick={() => (activo ? setSeguro(true) : onCambiar(true))}
          className="min-h-9 rounded-full px-2 text-xs font-semibold underline-offset-2 hover:underline">
          {activo ? 'Quitar' : 'Reactivar'}
        </button>
      )}
    </span>
  );
}

export function TarjetaMiembro({ miembro, nombreRol, onCambiar }: TarjetaMiembroProps) {
  const activo = estaActivo(miembro.roles);
  return (
    <li className={cn('flex flex-col gap-3 rounded-card bg-surface p-4 ring-1 ring-line', !activo && 'opacity-70')}>
      <div className="flex items-start gap-3">
        <span className="grid size-11 flex-none place-items-center rounded-tile bg-fuerte text-fuerte-ink" aria-hidden><UserRound size={20} /></span>
        <div className="min-w-0 flex-1">
          <p className="break-words text-base font-semibold leading-tight">
            {miembro.nombre || miembro.correo}
            {miembro.soyYo && <span className="ml-2 rounded-full bg-light px-2 py-0.5 text-xs font-medium text-muted">Vos</span>}
          </p>
          {miembro.nombre && <p className="break-all text-sm text-muted">{miembro.correo}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {miembro.roles.map((r) => (
          <RolChip key={r.codigo} rol={r} nombre={nombreRol(r.codigo)} propio={miembro.soyYo} onCambiar={(a) => onCambiar(r.codigo, a)} />
        ))}
      </div>
    </li>
  );
}
