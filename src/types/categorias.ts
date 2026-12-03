/**
 * categorias.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos de las categorías del catálogo (Bebidas → Gaseosas).
 *
 * POR QUÉ EXISTE: Fase 2b (docs/ERP_APP.md). La tabla viene de
 *            02_catalogo.sql; se escribe con 17_rpc_categorias.sql.
 *
 * USADO EN:   services/erp/categoriaService.ts, lib/categorias.ts,
 *             hooks/useCategorias.ts, components/erp/categorias/*
 * ---------------------------------------------------------------
 */

export type CategoryRow = {
  id: string;
  company_id: string;
  parent_id: string | null;
  name: string;
  archived: boolean;
};

export interface Categoria {
  id: string;
  nombre: string;
  // null = categoría; con valor = subcategoría (solo hay dos niveles).
  padreId: string | null;
  archivada: boolean;
}

export interface RamaCategoria {
  categoria: Categoria;
  hijas: Categoria[];
}

export interface CambioCategoria {
  id?: string;
  nombre: string;
  padreId?: string | null;
  archivada?: boolean;
}
