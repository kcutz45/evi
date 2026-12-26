/**
 * useMovimientos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cargar el historial de movimientos de inventario de la
 *            empresa con un filtro (compras, ventas, ajustes…) y darlo
 *            ya juntado por documento.
 *
 * POR QUÉ EXISTE: Historial «Movimientos» pedido por el cliente
 *            (17-dic-2026). Expone { data, isLoading, error, recargar }.
 *
 * DEPENDE DE: services/erp/movimientosService.ts, lib/movimientos.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/inventario/movimientos/page.tsx
 * ---------------------------------------------------------------
 */
import { useMemo } from 'react';
import { agruparMovimientos } from '@/lib/movimientos';
import { listarMovimientos } from '@/services/erp/movimientosService';
import type { FiltroMovimientos, MovimientoPlano } from '@/types/movimientos';
import { useAsyncData } from './useAsyncData';

const VACIO: MovimientoPlano[] = [];

export function useMovimientos(companyId: string | null, filtro: FiltroMovimientos) {
  const r = useAsyncData<MovimientoPlano[]>(
    () => (companyId ? listarMovimientos(companyId, filtro) : Promise.resolve(VACIO)),
    VACIO,
    `${companyId ?? ''}:${filtro}`,
  );
  const documentos = useMemo(() => agruparMovimientos(r.data, filtro), [r.data, filtro]);
  return { data: documentos, isLoading: r.isLoading, error: r.error, recargar: r.recargar };
}
