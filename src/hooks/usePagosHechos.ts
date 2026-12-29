/**
 * usePagosHechos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los pagos a proveedores del mes elegido y sus totales.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta; el mes y las sumas viven aquí.
 *
 * DEPENDE DE: services/erp/pagosHechosService.ts, lib/dates.ts
 * USADO EN:   app/(erp)/compras/pagos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { CENTAVOS } from '@/lib/constants';
import { inicioDeMesGT, moverMes } from '@/lib/dates';
import { listarPagosHechos } from '@/services/erp/pagosHechosService';
import type { PagoDelMes } from '@/types/porPagar';
import { useAsyncData } from './useAsyncData';

const VACIO: PagoDelMes[] = [];

export function usePagosHechos(companyId: string) {
  const [mes, setMes] = useState(() => inicioDeMesGT());
  const carga = useAsyncData(() => listarPagosHechos(companyId, mes), VACIO, `${companyId}-${mes}`);
  // Mientras llega el otro mes no se enseñan los pagos del anterior.
  const pagos = carga.isLoading ? VACIO : carga.data;
  const vigentes = pagos.filter((p) => !p.anulado);
  return {
    pagos, isLoading: carga.isLoading, error: carga.error, recargar: carga.recargar, mes, esMesActual: mes >= inicioDeMesGT(),
    mover: (n: number) => setMes((m) => moverMes(m, n)),
    total: vigentes.reduce((t, p) => t + Math.round(p.monto * CENTAVOS), 0) / CENTAVOS,
    cantidad: vigentes.length,
    proveedores: new Set(vigentes.map((p) => p.proveedorId)).size,
  };
}
