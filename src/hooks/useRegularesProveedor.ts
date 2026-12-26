/**
 * useRegularesProveedor.ts
 *
 * PROPÓSITO:  Lo que se le compra seguido al proveedor elegido, del último año.
 * POR QUÉ EXISTE: Alimenta la ventana de sugerencias de Comprar. Si falla queda vacío:
 *             sugerir ayuda, pero no debe frenar la compra.
 * DEPENDE DE: services/erp/historialProveedorService.ts, lib/regularesProveedor.ts
 * USADO EN:   compras/comprar/FlujoComprar.tsx
 */
'use client';

import { useMemo } from 'react';
import { enDiasGT, hoyGT } from '@/lib/dates';
import { productosRegulares, type ProductoRegular } from '@/lib/regularesProveedor';
import { listarComprasProveedor } from '@/services/erp/historialProveedorService';
import type { Producto } from '@/types/catalogo';
import type { CompraProveedor } from '@/types/historialCompras';
import { useAsyncData } from './useAsyncData';

const UN_ANIO = 365;
const VACIO: CompraProveedor[] = [];

export interface RegularesProveedor { items: ProductoRegular[]; isLoading: boolean }

export function useRegularesProveedor(companyId: string, proveedorId: string, productos: Producto[]): RegularesProveedor {
  const { data, isLoading } = useAsyncData(
    () => (proveedorId ? listarComprasProveedor(companyId, proveedorId, enDiasGT(-UN_ANIO), hoyGT()).catch(() => VACIO) : Promise.resolve(VACIO)),
    VACIO, `${companyId}|${proveedorId}`,
  );
  const items = useMemo(() => productosRegulares(data, productos), [data, productos]);
  return { items, isLoading };
}
