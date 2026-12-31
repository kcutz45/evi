/**
 * useDetalleAviso.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Carga el resumen de una notificación cuando se toca.
 *
 * POR QUÉ EXISTE: La campana solo trae cuántos; el detalle se pide al
 *            abrirlo, para no cargar listas que nadie está viendo.
 *
 * DEPENDE DE: lib/detalleAvisos.ts, services/erp/*, hooks/useAsyncData.ts
 * USADO EN:   components/erp/notificaciones/HojaNotificaciones.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { semanaCalendario, type TipoCalendario } from '@/lib/calendarioDia';
import { sumarDias } from '@/lib/calendarioPedidos';
import { DIAS_POR_SEMANA } from '@/lib/constants';
import { hoyGT } from '@/lib/dates';
import { renglonesDeAutorizaciones, renglonesDeBajos, renglonesDeDias, saleDelCalendario, type RenglonAviso } from '@/lib/detalleAvisos';
import { AVISAR_FIJO_DIAS, CLAVE_FIJOS, renglonesDeFijos } from '@/lib/gastos';
import { CLAVE_NOTAS, renglonesDeNotas } from '@/lib/notasCredito';
import { listarAutorizaciones } from '@/services/erp/autorizacionService';
import { cargarCalendario } from '@/services/erp/calendarioService';
import { listarFijosPorPagar } from '@/services/erp/gastoService';
import { cargarInventario } from '@/services/erp/inventarioService';
import { listarNotasPendientes } from '@/services/erp/notaCreditoService';
import { useAsyncData } from './useAsyncData';

async function cargar(companyId: string, clave: string, tipos: TipoCalendario[]): Promise<RenglonAviso[]> {
  if (clave === 'autorizaciones') return renglonesDeAutorizaciones((await listarAutorizaciones(companyId)).lista);
  if (clave === 'bajo-minimo') return renglonesDeBajos((await cargarInventario(companyId)).existencias);
  if (clave === CLAVE_NOTAS) return renglonesDeNotas(await listarNotasPendientes(companyId), hoyGT());
  if (clave === CLAVE_FIJOS) return renglonesDeFijos(await listarFijosPorPagar(companyId, sumarDias(hoyGT(), AVISAR_FIJO_DIAS)), hoyGT());
  if (!saleDelCalendario(clave)) return [];
  const hoy = hoyGT();
  const datos = await cargarCalendario(companyId, { desde: hoy, hasta: sumarDias(hoy, DIAS_POR_SEMANA) }, tipos);
  // Un día más que la semana: así cuenta la base «esta semana».
  return renglonesDeDias(clave, semanaCalendario(datos, hoy, hoy, DIAS_POR_SEMANA + 1), hoy);
}

export function useDetalleAviso(companyId: string, clave: string, tipos: TipoCalendario[]) {
  return useAsyncData<RenglonAviso[]>(() => cargar(companyId, clave, tipos), [], `${companyId}|${clave}`);
}
