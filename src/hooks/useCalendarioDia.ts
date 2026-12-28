/**
 * useCalendarioDia.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El calendario del Dashboard: los siete días que se están
 *            viendo (con ‹ ›), el filtro por tipo y los pendientes de cada día.
 *
 * POR QUÉ EXISTE: El componente solo pinta; aquí se decide qué se pide
 *            según el rol y se arma la semana con lib/calendarioDia.ts.
 *
 * DEPENDE DE: services/erp/calendarioService.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/panel/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { CALENDARIO_VACIO, semanaCalendario, type DatosCalendario, type TipoCalendario } from '@/lib/calendarioDia';
import { sumarDias } from '@/lib/calendarioPedidos';
import { DIAS_POR_SEMANA } from '@/lib/constants';
import { hoyGT } from '@/lib/dates';
import { cargarCalendario } from '@/services/erp/calendarioService';
import { useAsyncData } from './useAsyncData';

export function useCalendarioDia(companyId: string | null, tipos: TipoCalendario[]) {
  const hoy = hoyGT();
  const [desde, setDesde] = useState(hoy);
  const [filtro, setFiltro] = useState<TipoCalendario | 'todo'>('todo');
  const activo = companyId && tipos.length > 0 ? companyId : null;
  const carga = useAsyncData<DatosCalendario>(
    () => (activo ? cargarCalendario(activo, { desde, hasta: sumarDias(desde, DIAS_POR_SEMANA - 1) }, tipos) : Promise.resolve(CALENDARIO_VACIO)),
    CALENDARIO_VACIO,
    `${activo ?? ''}|${desde}|${tipos.join()}`,
    // Solo la semana que empieza hoy: es la que se ve al abrir.
    activo && desde === hoy ? `calendario|${activo}|${hoy}|${tipos.join()}` : undefined,
  );
  const dias = semanaCalendario(carga.data, desde, hoy);
  return {
    isLoading: carga.isLoading, error: carga.error, recargar: carga.recargar,
    companyId: activo, hoy, desde, tipos, filtro, setFiltro,
    dias: filtro === 'todo' ? dias : dias.map((d) => ({ ...d, eventos: d.eventos.filter((e) => e.tipo === filtro) })),
    desdeHoy: desde === hoy,
    anterior: () => setDesde((d) => sumarDias(d, -DIAS_POR_SEMANA)),
    siguiente: () => setDesde((d) => sumarDias(d, DIAS_POR_SEMANA)),
    irAHoy: () => setDesde(hoy),
  };
}

export type CalendarioDia = ReturnType<typeof useCalendarioDia>;
