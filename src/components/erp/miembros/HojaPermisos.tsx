/**
 * HojaPermisos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ajustar los permisos de una persona: cada uno según su puesto,
 *            permitido o quitado. Se guarda al elegir.
 *
 * POR QUÉ EXISTE: Pedido del dueño (31-dic-2026): solo se podían sumar
 *            permisos al puesto, no quitar (75_permisos_por_persona.sql).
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
import { permisosEfectivos, permisosPorArea, type ModoPermiso, type PermisosPersona } from '@/lib/permisosEquipo';
import type { Miembro, PermisoDisponible, RolDisponible } from '@/types/miembros';
import { AreaPermisos } from './AreaPermisos';

interface HojaPermisosProps {
  miembro: Miembro;
  roles: RolDisponible[];
  permisos: PermisoDisponible[];
  onCambiar: (permiso: string, modo: ModoPermiso) => Promise<string | null>;
  onCerrar: () => void;
}

function permisosDe(miembro: Miembro, roles: RolDisponible[]): PermisosPersona {
  const delRol = permisosDeSusRoles(miembro, roles);
  return {
    delRol, permitidos: new Set(miembro.permisosExtra), quitados: new Set(miembro.permisosQuitados),
    efectivos: permisosEfectivos(delRol, miembro.permisosExtra, miembro.permisosQuitados),
  };
}

export function HojaPermisos({ miembro, roles, permisos, onCambiar, onCerrar }: HojaPermisosProps) {
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState<string | null>(null);
  const [abierta, setAbierta] = useState<string | null>(null);
  const persona = permisosDe(miembro, roles);
  const cambiar = async (codigo: string, modo: ModoPermiso) => {
    if (guardando) return;
    setGuardando(codigo);
    setError(await onCambiar(codigo, modo));
    setGuardando(null);
  };
  const puesto = roles.filter((r) => miembro.roles.some((x) => x.codigo === r.codigo && estaActivo([x]))).map((r) => r.nombre).join(', ');
  return (
    <Hoja lateral titulo={`Permisos de ${miembro.nombre || 'esta persona'}`} onCerrar={onCerrar}
      subtitulo={`${puesto ? `Puesto: ${puesto}. ` : ''}Los cambios se guardan al elegir.`}>
      <ul className="flex flex-col gap-2">
        {permisosPorArea(permisos).map((a) => (
          <AreaPermisos key={a.id} area={a} abierta={abierta === a.id} persona={persona} guardando={guardando}
            onAlternar={() => setAbierta((x) => (x === a.id ? null : a.id))} onCambiar={(c, modo) => void cambiar(c, modo)} />
        ))}
      </ul>
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <p className="text-sm text-muted">Rige de inmediato. La persona verá el cambio en su menú al volver a abrir EVI.</p>
      <Button type="button" variant="primary" onClick={onCerrar} className="self-end">Listo</Button>
    </Hoja>
  );
}
