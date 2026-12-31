/**
 * TarjetaMiembro.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una persona del equipo: nombre, correo o teléfono y sus
 *            roles, cada uno con su botón para desactivarlo o reactivarlo.
 *            Además: sus permisos y, al personal con PIN, cambiarle el PIN.
 *
 * POR QUÉ EXISTE: Quitarle el acceso a un cajero que se fue tiene que
 *            ser un toque, pero con «¿Seguro?» para no hacerlo sin querer.
 *            Nada se borra: queda en la bitácora.
 *
 * DEPENDE DE: lib/miembros.ts, lib/personal.ts, types/miembros.ts
 * USADO EN:   components/erp/miembros/PantallaMiembros.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { KeyRound, SlidersHorizontal, UserRound } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { estaActivo } from '@/lib/miembros';
import { telefonoLegible } from '@/lib/personal';
import type { Miembro, RolDeMiembro } from '@/types/miembros';

interface TarjetaMiembroProps {
  miembro: Miembro;
  nombreRol: (codigo: string) => string;
  onCambiar: (rol: string, activo: boolean) => void;
  onPermisos: () => void;
  onCambiarPin: () => void;
}

const ACCION = 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-primary hover:bg-primary-soft lg:min-h-9';

// Permisos y PIN: no a uno mismo ni a un Dueño (ya puede todo).
function Acciones({ miembro, onPermisos, onCambiarPin }: Pick<TarjetaMiembroProps, 'miembro' | 'onPermisos' | 'onCambiarPin'>) {
  if (!miembro.editable || miembro.soyYo || miembro.roles.some((r) => r.codigo === 'dueno')) return null;
  const ajustes = miembro.permisosExtra.length + miembro.permisosQuitados.length;
  return (
    <div className="-mx-1 flex flex-wrap gap-1 border-t border-line pt-2">
      <button type="button" onClick={onPermisos} className={ACCION}>
        <SlidersHorizontal size={15} aria-hidden />Permisos{ajustes > 0 && ` · ${ajustes} ajustado${ajustes === 1 ? '' : 's'}`}
      </button>
      {miembro.personal && (
        <button type="button" onClick={onCambiarPin} className={ACCION}><KeyRound size={15} aria-hidden />Cambiar PIN</button>
      )}
    </div>
  );
}

const CHIP = 'inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium ring-1 lg:min-h-9';

function RolChip({ rol, nombre, propio, editable, onCambiar }: { rol: RolDeMiembro; nombre: string; propio: boolean; editable: boolean; onCambiar: (activo: boolean) => void }) {
  const [seguro, setSeguro] = useState(false);
  const activo = estaActivo([rol]);
  // Nadie se quita a sí mismo el rol de Dueño (también lo frena la base).
  const fijo = !editable || (propio && rol.codigo === 'dueno');
  if (seguro) {
    return (
      <span className={cn(CHIP, 'flex-wrap py-1 bg-gold-soft text-gold-ink ring-gold-dark/25')}>
        ¿Quitar {nombre}?
        <button type="button" onClick={() => { setSeguro(false); onCambiar(false); }} className="min-h-11 rounded-full bg-gold px-3 font-semibold text-carbon lg:min-h-9">Sí</button>
        <button type="button" autoFocus onClick={() => setSeguro(false)} className="min-h-11 px-2 text-gold-ink lg:min-h-9">No</button>
      </span>
    );
  }
  return (
    <span className={cn(CHIP, activo ? 'bg-mint-soft text-mint-ink ring-mint-dark/20 dark:text-mint-dark' : 'bg-light text-muted ring-line')}>
      {nombre}{!activo && ' · sin acceso'}
      {!fijo && (
        <button type="button" onClick={() => (activo ? setSeguro(true) : onCambiar(true))}
          className="min-h-11 rounded-full px-2 text-xs font-semibold underline-offset-2 hover:underline lg:min-h-9">
          {activo ? 'Quitar' : 'Reactivar'}
        </button>
      )}
    </span>
  );
}

export function TarjetaMiembro({ miembro, nombreRol, onCambiar, onPermisos, onCambiarPin }: TarjetaMiembroProps) {
  const contacto = miembro.personal && miembro.telefono ? `Tel. ${telefonoLegible(miembro.telefono)} · con PIN` : miembro.correo;
  const activo = estaActivo(miembro.roles);
  return (
    <li className={cn('flex flex-col gap-2.5 rounded-card p-3.5 ring-1 ring-line', activo ? 'bg-surface' : 'bg-light text-muted')}>
      <div className="flex items-start gap-2.5">
        <span className="grid size-9 flex-none place-items-center rounded-tile bg-fuerte text-fuerte-ink" aria-hidden><UserRound size={17} /></span>
        <div className="min-w-0 flex-1">
          <p className="break-words text-base font-semibold leading-tight">
            {miembro.nombre || contacto}
            {miembro.soyYo && <span className="ml-2 rounded-full bg-light px-2 py-0.5 text-xs font-medium text-muted">Usted</span>}
          </p>
          {miembro.nombre && <p className="break-all text-sm text-muted">{contacto}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {miembro.roles.map((r) => (
          <RolChip key={r.codigo} rol={r} nombre={nombreRol(r.codigo)} propio={miembro.soyYo} editable={miembro.editable} onCambiar={(a) => onCambiar(r.codigo, a)} />
        ))}
      </div>
      <Acciones miembro={miembro} onPermisos={onPermisos} onCambiarPin={onCambiarPin} />
    </li>
  );
}
