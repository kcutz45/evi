/**
 * useRecepcionesRecientes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las entregas ya recibidas de la empresa, para avisar en
 *            «Revisar» si hoy ya se recibió algo del mismo proveedor.
 *
 * POR QUÉ EXISTE: Recibir dos veces la misma entrega duplica el
 *            inventario y la deuda. Si falla la carga no se muestra
 *            aviso: no frena la recepción.
 *
 * DEPENDE DE: services/erp/compraService.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/compras/recibir/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { listarRecepciones } from '@/services/erp/compraService';
import type { Proveedor, Recepcion } from '@/types/compras';
import { useAsyncData } from './useAsyncData';

const NINGUNA: Recepcion[] = [];

export function useRecepcionesRecientes(companyId: string, proveedores: Proveedor[]): Recepcion[] {
  // Espera a los proveedores: con ellos salen los nombres.
  const listo = proveedores.length > 0;
  const carga = useAsyncData<Recepcion[]>(() => (listo ? listarRecepciones(companyId, proveedores) : Promise.resolve(NINGUNA)),
    NINGUNA, `${companyId}-${proveedores.length}`);
  return carga.error ? NINGUNA : carga.data;
}
