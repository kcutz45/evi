/**
 * HojaPermisosExtra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Además de su rol, darle a una persona permisos sueltos
 *            (anular ventas, cobrar a clientes…). Cada casilla se guarda
 *            al tocarla.
 *
 * POR QUÉ EXISTE: Decidido con el dueño: a un cajero se le pueden sumar
 *            algunos permisos sin cambiarle el rol (37_personal_pin.sql).
 *            Va por áreas; lo que su rol ya trae se ve y no se toca.
 *
 * DEPENDE DE: components/ui (Hoja, Button), AreaPermisos.tsx, lib/miembros.ts, lib/permisosEquipo.ts
 * USADO EN:   components/erp/miembros/PantallaMiembros.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { estaActivo, permisosDeSusRoles } from '@/lib/miembros';
import { permisosPorArea } from '@/lib/permisosEquipo';
import type { Miembro, PermisoDisponible, RolDisponible } from '@/types/miembros';
import { AreaPermisos } from './AreaPermisos';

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
  const areas = permisosPorArea(permisos);
  const [abierta, setAbierta] = useState<string | null>(null);
  const cambiar = async (codigo: string, activo: boolean) => {
    if (guardando) return;
    setGuardando(codigo);
    setError(await onCambiar(codigo, activo));
    setGuardando(null);
  };
  const nombreRol = roles.filter((r) => miembro.roles.some((x) => x.codigo === r.codigo && estaActivo([x]))).map((r) => r.nombre).join(', ');
  return (
    <Hoja lateral titulo={`Permisos de ${miembro.nombre || 'esta persona'}`} onCerrar={onCerrar}
      subtitulo={`${nombreRol ? `Rol: ${nombreRol}. ` : ''}Los cambios se guardan al marcar.`}>
      <ul className="flex flex-col gap-2">
        {areas.map((a) => (
          <AreaPermisos key={a.id} area={a} abierta={abierta === a.id} delRol={delRol} extra={extra} guardando={guardando}
            onAlternar={() => setAbierta((x) => (x === a.id ? null : a.id))} onCambiar={(c, activo) => void cambiar(c, activo)} />
        ))}
      </ul>
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <p className="text-sm text-muted">La persona verá el cambio al volver a abrir EVI.</p>
      <Button type="button" variant="primary" onClick={onCerrar} className="self-end">Listo</Button>
    </Hoja>
  );
}
