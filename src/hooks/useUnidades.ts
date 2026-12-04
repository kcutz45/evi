/**
 * useUnidades.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Unidades de medida del ERP (unidad, libra, tableta…):
 *            { data, isLoading, error }.
 *
 * POR QUÉ EXISTE: Son las mismas para todas las empresas (13_arranque);
 *            el paso "Qué es" las filtra según el tipo de producto.
 *
 * DEPENDE DE: services/erp/productoService.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/productos/nuevo/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { listarUnidades } from '@/services/erp/productoService';
import type { UnitRow } from '@/types/catalogo';
import { useAsyncData } from './useAsyncData';

export function useUnidades() {
  return useAsyncData<UnitRow[]>(listarUnidades, []);
}
