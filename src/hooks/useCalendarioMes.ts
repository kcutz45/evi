/**
 * useCalendarioMes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las seis semanas que se ven de un mes, con lo de cada día.
 *
 * POR QUÉ EXISTE: El bloque del Dashboard solo carga siete días. Al abrir el
 *            calendario se pide el mes entero, y solo entonces.
 *
 * DEPENDE DE: services/erp/calendarioService.ts, lib/calendarioDia.ts
 * USADO EN:   components/erp/panel/calendario/HojaCalendario.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CALENDARIO_VACIO, semanaCalendario, type DatosCalendario, type TipoCalendario } from '@/lib/calendarioDia';
import { lunesDe, sumarDias } from '@/lib/calendarioPedidos';
import { DIAS_POR_SEMANA } from '@/lib/constants';
import { cargarCalendario } from '@/services/erp/calendarioService';
import { useAsyncData } from './useAsyncData';

const DIAS_A_LA_VISTA = DIAS_POR_SEMANA * 6;

export function useCalendarioMes(companyId: string, tipos: TipoCalendario[], mes: string, hoy: string) {
  const desde = lunesDe(mes);
  const carga = useAsyncData<DatosCalendario>(
    () => cargarCalendario(companyId, { desde, hasta: sumarDias(desde, DIAS_A_LA_VISTA - 1) }, tipos),
    CALENDARIO_VACIO,
    `${companyId}|${desde}|${tipos.join()}`,
  );
  return { isLoading: carga.isLoading, error: carga.error, recargar: carga.recargar, dias: semanaCalendario(carga.data, desde, hoy, DIAS_A_LA_VISTA) };
}
