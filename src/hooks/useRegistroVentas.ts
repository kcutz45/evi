/**
 * useRegistroVentas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El día elegido del registro de ventas y sus ventas.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta; aquí vive el estado y la carga.
 *
 * DEPENDE DE: services/erp/registroVentasService.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/ventas/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { sumarDias } from '@/lib/calendarioPedidos';
import { hoyGT } from '@/lib/dates';
import type { VentaRegistrada } from '@/lib/registroVentas';
import { cargarRegistroVentas } from '@/services/erp/registroVentasService';
import { useAsyncData } from './useAsyncData';

const VACIO: VentaRegistrada[] = [];

export function useRegistroVentas(companyId: string) {
  const hoy = hoyGT();
  const [dia, setDia] = useState(hoy);
  const carga = useAsyncData<VentaRegistrada[]>(() => cargarRegistroVentas(companyId, dia), VACIO, `${companyId}|${dia}`);
  return {
    ventas: carga.data, isLoading: carga.isLoading, error: carga.error, recargar: carga.recargar, dia, hoy,
    // El campo de fecha queda vacío mientras se escribe: se conserva el día anterior.
    elegirDia: (d: string) => { if (d && d <= hoy) setDia(d); },
    anterior: () => setDia((d) => sumarDias(d, -1)),
    siguiente: () => setDia((d) => (d < hoy ? sumarDias(d, 1) : d)),
  };
}

export type RegistroVentasDia = ReturnType<typeof useRegistroVentas>;
