/**
 * useProductos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Catálogo de la empresa activa con su filtro (texto, tipo,
 *            archivados): { data, filtrados, isLoading, error, … }.
 *
 * POR QUÉ EXISTE: La lista de Productos busca mientras se escribe sin
 *            volver a consultar: el filtro corre sobre lo ya cargado.
 *
 * DEPENDE DE: services/erp/productoService.ts, lib/catalogo.ts,
 *             hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/productos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useMemo, useState } from 'react';
import { filtrarProductos, type FiltroProductos } from '@/lib/catalogo';
import { idsConHijas } from '@/lib/categorias';
import { archivarProducto, listarProductos } from '@/services/erp/productoService';
import type { Producto } from '@/types/catalogo';
import type { Categoria } from '@/types/categorias';
import { useAsyncData } from './useAsyncData';

const FILTRO_INICIAL: FiltroProductos = { texto: '', tipo: 'todos', archivados: false, categoria: '' };

export function useProductos(companyId: string | null, categorias: Categoria[]) {
  const carga = useAsyncData<Producto[]>(
    () => (companyId ? listarProductos(companyId) : Promise.resolve([])),
    [],
    companyId ?? '',
  );
  const [filtro, setFiltro] = useState<FiltroProductos>(FILTRO_INICIAL);
  const filtrados = useMemo(() => {
    const permitidas = filtro.categoria ? idsConHijas(categorias, filtro.categoria) : undefined;
    return filtrarProductos(carga.data, filtro, permitidas);
  }, [carga.data, filtro, categorias]);

  const cambiarFiltro = (cambio: Partial<FiltroProductos>) => setFiltro((f) => ({ ...f, ...cambio }));

  // Se quita de la lista al instante; si el servidor falla, se recarga.
  const archivar = async (id: string, archivar: boolean) => {
    carga.establecer((lista) => lista.map((p) => (p.id === id ? { ...p, archivado: archivar } : p)));
    try {
      await archivarProducto(id, archivar);
    } catch (err) {
      carga.recargar();
      throw err;
    }
  };

  return { ...carga, filtrados, filtro, cambiarFiltro, archivar };
}
