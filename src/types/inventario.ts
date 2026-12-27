/**
 * inventario.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos del inventario: filas de la base (ubicaciones,
 *            existencias, costos, lotes) y lo que pinta la app
 *            (existencia por producto, líneas del inventario inicial).
 *
 * POR QUÉ EXISTE: Fase 3 de docs/ERP_APP.md. Las existencias se leen
 *            directo; se escriben solo por confirm_inventory_document
 *            (11_rpc_compras_inventario.sql).
 *
 * USADO EN:   services/erp/inventarioService.ts, lib/inventario.ts,
 *             hooks/useInventario.ts, components/erp/inventario/*
 * ---------------------------------------------------------------
 */
import type { Producto } from './catalogo';

// ------------------------------------------------------------- filas
export type LocationRow = {
  id: string; company_id: string; code: string; name: string; kind: string; is_sellable: boolean; archived: boolean;
};
export type LocationInsert = { company_id: string; code: string; name: string; kind: 'interna'; is_sellable: boolean };
export type StockLevelRow = { company_id: string; variant_id: string; location_id: string; lot_id: string | null; quantity: number };
export type VariantCostRow = { company_id: string; variant_id: string; avg_cost: number; last_cost: number };
export type LotRow = { id: string; company_id: string; variant_id: string; code: string; expiry_date: string | null; blocked: boolean };

// ----------------------------------------------------------- dominio
export interface Ubicacion {
  id: string;
  nombre: string;
  vendible: boolean;
}

export interface Existencia {
  producto: Producto;
  // Todo en unidad base (unidades, libras…).
  total: number;
  porUbicacion: Record<string, number>;
  // Lo mismo por sabor (variante → ubicación → cantidad): un traslado saca de un sabor.
  porSabor: Record<string, Record<string, number>>;
  // Costo promedio por unidad base; 0 = todavía sin costo.
  costo: number;
  valor: number;
  bajo: boolean;
  // Vencimiento más cercano con existencia (AAAA-MM-DD) o null.
  vence: string | null;
}

// Lo que hay de un lote en una ubicación (para elegir qué lote sale).
export interface LoteExistencia {
  id: string;
  variantId: string;
  ubicacionId: string;
  codigo: string;
  vence: string | null;
  cantidad: number;
  bloqueado: boolean;
}

export interface DatosInventario {
  productos: Producto[];
  ubicaciones: Ubicacion[];
  existencias: Existencia[];
  lotes: LoteExistencia[];
}

// ------------------------------------------- ajustes, mermas, traslados
export type TipoMovimiento = 'ajuste' | 'merma' | 'traslado';
// Ajuste por conteo ("conté 13") o por diferencia ("faltan 2").
export type ModoAjuste = 'conteo' | 'diferencia';
export type PasoMovimiento = 'tipo' | 'motivo' | 'donde' | 'productos' | 'revisar';

export interface LineaMovimiento {
  clave: string;
  productoId: string;
  presentacionId: string;
  cantidad: string;
  // Sabor elegido (solo si el producto tiene varios).
  varianteId?: string;
  // Solo en ajustes: sobra (entrada) o falta (salida).
  direccion: 'entrada' | 'salida';
  // Entrada: costo por presentación ('' = el promedio actual).
  costo: string;
  // Salida de un producto con vencimiento: el lote que sale ('' = el que vence primero).
  loteId: string;
  // Entrada de un producto con vencimiento.
  lote: string;
  vence: string;
}

// Una fila del formulario: cantidad y costo por la presentación elegida
// (ej. 2 cajas a Q48.00 la caja). Se pasa a unidad base al confirmar.
export interface LineaInicial {
  clave: string;
  productoId: string;
  presentacionId: string;
  // Sabor elegido (solo si el producto tiene varios).
  varianteId?: string;
  cantidad: string;
  costo: string;
  lote: string;
  vence: string;
}
