/**
 * useListasPrecios.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las listas de precios de la empresa activa y cómo crear,
 *            renombrar, archivar o recuperar una.
 *
 * POR QUÉ EXISTE: La ficha del producto y la pantalla de listas usan
 *            las mismas listas; aquí se carga y se recarga tras guardar.
 *
 * DEPENDE DE: services/erp/precioService.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/productos/listas/page.tsx,
 *             app/(erp)/productos/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { guardarLista, listarListas } from '@/services/erp/precioService';
import type { ListaPrecios } from '@/types/precios';
import { useAsyncData } from './useAsyncData';

export function useListasPrecios(companyId: string | null) {
  const carga = useAsyncData<ListaPrecios[]>(
    () => (companyId ? listarListas(companyId) : Promise.resolve([])),
    [],
    companyId ?? '',
  );
  const [enviando, setEnviando] = useState(false);

  const guardar = async (lista: { id?: string; nombre: string; archivada?: boolean }) => {
    if (!companyId) return;
    setEnviando(true);
    try {
      await guardarLista(companyId, lista);
      carga.recargar();
    } finally {
      setEnviando(false);
    }
  };

  return { ...carga, enviando, guardar };
}
