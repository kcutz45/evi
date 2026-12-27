/**
 * precios.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos de listas de precios ("Público", "Mayorista"…) y de
 *            escalas por cantidad (desde 12 a Q1.75).
 *
 * POR QUÉ EXISTE: Fase 2b (docs/ERP_APP.md). Las filas vienen de
 *            04_terceros_precios.sql; se escriben con las RPC de
 *            16_rpc_precios.sql.
 *
 * USADO EN:   services/erp/precioService.ts, lib/precios.ts,
 *             hooks/useListasPrecios.ts, hooks/useFichaProducto.ts,
 *             components/erp/precios/*
 * ---------------------------------------------------------------
 */
import type { PriceRow, Producto } from './catalogo';

export type PriceListRow = { id: string; company_id: string; name: string; is_default: boolean; archived: boolean };

export interface ListaPrecios {
  id: string;
  nombre: string;
  // La principal ("Público") es la que se cobra si el cliente no tiene otra.
  principal: boolean;
  archivada: boolean;
}

// Desde cuántas presentaciones aplica el precio (1 = precio normal).
export interface Escala {
  minimo: number;
  precio: number;
}

export type PrecioVigente = Pick<PriceRow, 'price_list_id' | 'presentation_id' | 'variant_id' | 'min_qty' | 'price'>;

export interface FichaProducto {
  producto: Producto;
  precios: PrecioVigente[];
  // Costo por unidad base (promedio ponderado y el de la última entrada); 0 = sin costo.
  costo: { promedio: number; ultimo: number };
  // Existencia por ubicación real (Tienda, Bodega), en unidad base.
  existencia: { ubicacion: string; cantidad: number }[];
  // Existencia de cada variante (sabor) en tienda y bodega, en unidad base.
  porSabor: Record<string, number>;
  // Lista principal: el precio propio de una variante se guarda en esta.
  listaPrincipal: string | null;
  // Solo los medicamentos los llevan.
  sanitarios: { concentracion: string | null; forma: string | null; laboratorio: string | null; registro: string | null };
}

// Lo que el usuario escribe en el editor de escalas (texto crudo).
export interface FilaEscala {
  clave: string;
  minimo: string;
  precio: string;
}
