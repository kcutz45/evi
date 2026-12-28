/**
 * useProductosVista.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cargar los productos a la vista en Vender, con los precios
 *            del cliente elegido, y mostrar más.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta; al cambiar de cliente o terminar
 *            una venta cambian precios y existencias.
 *
 * DEPENDE DE: services/erp/productosVistaService.ts, hooks/useAsyncData.ts
 * USADO EN:   hooks/useVender.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { productosALaVista, type VistaProductos } from '@/services/erp/productosVistaService';
import { useAsyncData } from './useAsyncData';

const POR_TANDA = 40;
// pos_products acepta 200 a la vez.
const MAXIMO = 200;
const NINGUNO: VistaProductos = { productos: [], total: 0 };

export function useProductosVista(companyId: string, listaId: string | null) {
  const [limite, setLimite] = useState(POR_TANDA);
  const carga = useAsyncData<VistaProductos>(() => productosALaVista(companyId, listaId, limite), NINGUNO, `${companyId}:${listaId ?? ''}:${limite}`);
  return {
    productos: carga.data.productos, cargando: carga.isLoading, error: carga.error, recargar: carga.recargar,
    hayMas: limite < Math.min(MAXIMO, carga.data.total), verMas: () => setLimite((n) => Math.min(MAXIMO, n + POR_TANDA)),
  };
}

export type VistaVenta = ReturnType<typeof useProductosVista>;
