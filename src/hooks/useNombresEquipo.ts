/**
 * useNombresEquipo.ts
 *
 * PROPÓSITO:  De id de usuario a nombre, para decir quién recibió cada entrega.
 * POR QUÉ EXISTE: La base solo entrega el equipo al Dueño (list_company_members); a los
 *             demás roles no se les consulta y simplemente no ven ese nombre.
 * DEPENDE DE: services/erp/miembrosService.ts
 * USADO EN:   app/(erp)/compras/page.tsx
 */
'use client';

import { useMemo } from 'react';
import { listarEquipo } from '@/services/erp/miembrosService';
import type { Miembro } from '@/types/miembros';
import { useAsyncData } from './useAsyncData';

const VACIO: Miembro[] = [];

export function useNombresEquipo(companyId: string, esDueno: boolean): ReadonlyMap<string, string> {
  const { data } = useAsyncData(
    () => (esDueno ? listarEquipo(companyId).then((e) => e.miembros).catch(() => VACIO) : Promise.resolve(VACIO)), VACIO, `${companyId}|${esDueno}`,
  );
  return useMemo(() => new Map(data.map((m) => [m.userId, m.nombre || m.correo])), [data]);
}
