/**
 * useCompras.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las recepciones de mercadería de la empresa (la más nueva
 *            arriba) con su proveedor, valor y si ya tienen factura.
 *
 * POR QUÉ EXISTE: La pantalla de Compras muestra qué entró y qué falta
 *            facturar; necesita los proveedores para poner nombres.
 *
 * DEPENDE DE: services/erp/compraService.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/compras/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { listarProveedores, listarRecepciones } from '@/services/erp/compraService';
import type { Proveedor, Recepcion } from '@/types/compras';
import { useAsyncData } from './useAsyncData';

interface DatosCompras {
  recepciones: Recepcion[];
  proveedores: Proveedor[];
}

const VACIO: DatosCompras = { recepciones: [], proveedores: [] };

async function cargar(companyId: string): Promise<DatosCompras> {
  const proveedores = await listarProveedores(companyId);
  return { proveedores, recepciones: await listarRecepciones(companyId, proveedores) };
}

export function useCompras(companyId: string | null) {
  return useAsyncData<DatosCompras>(() => (companyId ? cargar(companyId) : Promise.resolve(VACIO)), VACIO, companyId ?? '');
}
