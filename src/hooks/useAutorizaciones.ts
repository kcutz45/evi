/**
 * useAutorizaciones.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La pantalla Pendientes: las autorizaciones de la empresa
 *            (quien decide ve todas; los demás, las suyas) y aprobar o
 *            rechazar: { data, isLoading, error, decidir }.
 *
 * POR QUÉ EXISTE: Une services/erp/autorizacionService.ts con la
 *            pantalla. La base decide quién puede aprobar qué.
 *
 * DEPENDE DE: hooks/useAsyncData.ts, services/erp/autorizacionService.ts
 * USADO EN:   app/(erp)/pendientes/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { decidirAutorizacion, listarAutorizaciones } from '@/services/erp/autorizacionService';
import type { ListaAutorizaciones } from '@/types/clientes';
import { useAsyncData } from './useAsyncData';

const VACIO: ListaAutorizaciones = { puedeDecidir: false, lista: [] };

export function useAutorizaciones(companyId: string) {
  const carga = useAsyncData(() => listarAutorizaciones(companyId), VACIO, companyId);
  // La que se está decidiendo: solo esa tarjeta muestra «Guardando…».
  const [decidiendo, setDecidiendo] = useState<string | null>(null);

  // Devuelve el error para mostrarlo en la tarjeta, o null si salió bien.
  const decidir = async (id: string, aprobar: boolean, nota: string): Promise<string | null> => {
    setDecidiendo(id);
    try {
      await decidirAutorizacion(id, aprobar, nota.trim());
      carga.recargar();
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'No fue posible guardar la decisión.';
    } finally {
      setDecidiendo(null);
    }
  };

  return { ...carga, decidiendo, decidir };
}
