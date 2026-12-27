/**
 * useCategorias.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las categorías de la empresa activa; crear, renombrar,
 *            archivar y agregar de una vez las sugeridas del giro.
 *
 * POR QUÉ EXISTE: La pantalla de categorías, "Nuevo producto", la
 *            ficha y el filtro de productos usan la misma lista.
 *
 * DEPENDE DE: services/erp/categoriaService.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/productos/**
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { guardarCategoria, listarCategorias } from '@/services/erp/categoriaService';
import type { CambioCategoria, Categoria } from '@/types/categorias';
import { useAsyncData } from './useAsyncData';

export function useCategorias(companyId: string | null) {
  const carga = useAsyncData<Categoria[]>(
    () => (companyId ? listarCategorias(companyId) : Promise.resolve([])),
    [],
    companyId ?? '',
  );
  const [enviando, setEnviando] = useState(false);

  const enviar = async <T,>(trabajo: (id: string) => Promise<T>): Promise<T | undefined> => {
    if (!companyId) return undefined;
    setEnviando(true);
    try {
      return await trabajo(companyId);
    } finally {
      setEnviando(false);
      carga.recargar();
    }
  };

  const guardar = (cambio: CambioCategoria) => enviar((id) => guardarCategoria(id, cambio));

  // Una por una: si una ya existe (otra persona la creó), las demás siguen.
  const crearVarias = (nombres: string[]) => enviar(async (id) => {
    for (const nombre of nombres) {
      await guardarCategoria(id, { nombre }).catch(() => undefined);
    }
  });

  return { ...carga, enviando, guardar, crearVarias };
}
