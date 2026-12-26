/**
 * useComprasProveedor.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Compras a un proveedor en un intervalo, sus precios del último año y sus pedidos abiertos.
 *
 * POR QUÉ EXISTE: Une los servicios con las pestañas de la ficha del proveedor.
 *
 * DEPENDE DE: hooks/usePeriodoFicha.ts, hooks/useAsyncData.ts, historialProveedorService.ts, costoPapelService.ts, pedidoService.ts
 * USADO EN:   components/erp/compras/proveedor
 * ---------------------------------------------------------------
 */
'use client';

import { enDiasGT, hoyGT } from '@/lib/dates';
import { estaAbierto } from '@/lib/pedidos';
import { preciosDeProveedor } from '@/lib/preciosProveedor';
import { cargarCostosPorProveedor } from '@/services/erp/costoPapelService';
import { listarComprasProveedor } from '@/services/erp/historialProveedorService';
import { listarPedidos } from '@/services/erp/pedidoService';
import type { CompraProveedor, PrecioProveedor } from '@/types/historialCompras';
import type { Pedido } from '@/types/pedidos';
import { useAsyncData } from './useAsyncData';
import { usePeriodoFicha } from './usePeriodoFicha';

const UN_ANIO = 365;

export function useComprasProveedor(companyId: string, proveedorId: string) {
  const periodo = usePeriodoFicha('anio');
  const { desde, hasta } = periodo;
  const carga = useAsyncData<CompraProveedor[] | null>(
    () => listarComprasProveedor(companyId, proveedorId, desde, hasta), null, `${companyId}|${proveedorId}|${desde}|${hasta}`,
  );
  return { ...carga, ...periodo };
}

export function usePreciosProveedor(companyId: string, proveedorId: string) {
  return useAsyncData<PrecioProveedor[] | null>(async () => {
    const [compras, otros] = await Promise.all([
      listarComprasProveedor(companyId, proveedorId, enDiasGT(-UN_ANIO), hoyGT()), cargarCostosPorProveedor(companyId),
    ]);
    return preciosDeProveedor(compras, proveedorId, otros);
  }, null, `${companyId}|${proveedorId}`);
}

// El que llega antes, primero.
export function usePedidosAbiertos(companyId: string, proveedorId: string) {
  return useAsyncData<Pedido[] | null>(async () => (await listarPedidos(companyId))
    .filter((p) => p.proveedorId === proveedorId && estaAbierto(p)).sort((a, b) => a.llega.localeCompare(b.llega)), null, `${companyId}|${proveedorId}`);
}
