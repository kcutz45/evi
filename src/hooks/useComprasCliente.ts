/**
 * useComprasCliente.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las compras de un cliente en el intervalo elegido.
 *
 * POR QUÉ EXISTE: Une el selector de fechas con el historial del cliente.
 *
 * DEPENDE DE:hooks/usePeriodoFicha.ts, hooks/useAsyncData.ts, services/erp/historialClienteService.ts
 * USADO EN:  components/erp/clientes/ficha
 * ---------------------------------------------------------------
 */
'use client';

import { listarComprasCliente } from '@/services/erp/historialClienteService';
import type { CompraHistorial } from '@/types/historialCompras';
import { useAsyncData } from './useAsyncData';
import { usePeriodoFicha } from './usePeriodoFicha';

export function useComprasCliente(companyId: string, clienteId: string) {
  const periodo = usePeriodoFicha('anio');
  const { desde, hasta } = periodo;
  const carga = useAsyncData<CompraHistorial[] | null>(
    () => listarComprasCliente(companyId, clienteId, desde, hasta), null, `${companyId}|${clienteId}|${desde}|${hasta}`,
  );
  return { ...carga, ...periodo };
}
