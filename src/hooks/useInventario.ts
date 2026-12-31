/**
 * useInventario.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Existencias de la empresa activa con su filtro (texto,
 *            ubicación, solo los bajos) y el resumen de arriba (valor
 *            del inventario, productos con existencia, bajos).
 *
 * POR QUÉ EXISTE: La pantalla de Inventario busca mientras se escribe
 *            sin volver a consultar: el filtro corre sobre lo cargado.
 *
 * DEPENDE DE: services/erp/inventarioService.ts, lib/catalogo.ts,
 *             hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/inventario/page.tsx, app/(erp)/inventario/inicial, app/(erp)/productos/page.tsx (existencias)
 * ---------------------------------------------------------------
 */
'use client';

import { useMemo, useState } from 'react';
import { filtrarProductos } from '@/lib/catalogo';
import { idsConHijas } from '@/lib/categorias';
import { cargarInventario, ponerVendible } from '@/services/erp/inventarioService';
import type { Categoria } from '@/types/categorias';
import type { DatosInventario, Existencia } from '@/types/inventario';
import { useAsyncData } from './useAsyncData';

export interface FiltroInventario {
  texto: string;
  // id de ubicación ('' = todas).
  ubicacion: string;
  soloBajos: boolean;
  // id de categoría ('' = todas); incluye sus subcategorías.
  categoria: string;
}

const VACIO: DatosInventario = { productos: [], ubicaciones: [], existencias: [], lotes: [] };
// Fija: un [] nuevo en cada render volvería a filtrar siempre.
const SIN_CATEGORIAS: Categoria[] = [];
const FILTRO_INICIAL: FiltroInventario = { texto: '', ubicacion: '', soloBajos: false, categoria: '' };

function filtrar(datos: DatosInventario, filtro: FiltroInventario, categorias: Categoria[]): Existencia[] {
  const permitidas = filtro.categoria ? idsConHijas(categorias, filtro.categoria) : undefined;
  const ids = new Set(filtrarProductos(datos.productos, { texto: filtro.texto, tipo: 'todos', archivados: false, categoria: filtro.categoria }, permitidas).map((p) => p.id));
  return datos.existencias
    .filter((e) => ids.has(e.producto.id))
    .filter((e) => !filtro.soloBajos || e.bajo)
    .filter((e) => !filtro.ubicacion || (e.porUbicacion[filtro.ubicacion] ?? 0) > 0);
}

// categorias: para filtrar por categoría (vacío = no se filtra).
// soloBajos: el Panel «Hoy» abre Inventario ya filtrado en los bajos del mínimo (?bajos=1).
export function useInventario(companyId: string | null, categorias: Categoria[] = SIN_CATEGORIAS, soloBajos = false) {
  const carga = useAsyncData<DatosInventario>(
    () => (companyId ? cargarInventario(companyId) : Promise.resolve(VACIO)),
    VACIO,
    companyId ?? '',
  );
  const [filtro, setFiltro] = useState<FiltroInventario>({ ...FILTRO_INICIAL, soloBajos });
  const filtradas = useMemo(() => filtrar(carga.data, filtro, categorias), [carga.data, filtro, categorias]);
  const resumen = useMemo(() => {
    const ex = carga.data.existencias;
    return {
      valor: Math.round(ex.reduce((t, e) => t + e.valor, 0) * 100) / 100,
      conExistencia: ex.filter((e) => e.total > 0).length,
      sinCosto: ex.filter((e) => e.total > 0 && e.costo === 0).length,
      bajos: ex.filter((e) => e.bajo).length,
    };
  }, [carga.data]);

  const cambiarFiltro = (cambio: Partial<FiltroInventario>) => setFiltro((f) => ({ ...f, ...cambio }));
  const cambiarVendible = async (ubicacionId: string, vendible: boolean): Promise<string | null> => {
    if (!companyId) return null;
    try {
      await ponerVendible(companyId, ubicacionId, vendible);
      carga.recargar();
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'No fue posible cambiar la ubicación.';
    }
  };
  return { ...carga, filtradas, filtro, cambiarFiltro, cambiarVendible, resumen };
}

// Productos: cuánto hay de cada uno (pedido del cliente, 17-dic-2026: «qué es lo que tengo»). null mientras carga o sin empresa.
export function useExistenciasPorProducto(companyId: string | null): Map<string, number> | null {
  const { data, isLoading } = useInventario(companyId);
  return useMemo(() => (!companyId || (isLoading && data.existencias.length === 0) ? null
    : new Map(data.existencias.map((e) => [e.producto.id, e.total]))), [companyId, data, isLoading]);
}
