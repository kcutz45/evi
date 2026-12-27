/**
 * catalogo.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos del catálogo del ERP: filas de Supabase (products,
 *            presentations, barcodes, prices, units) y los objetos que
 *            usa la app (Producto, NuevoProducto).
 *
 * POR QUÉ EXISTE: Fase 2 de docs/ERP_APP.md. Las filas reflejan
 *            supabase/erp/02_catalogo.sql y 04_terceros_precios.sql.
 *
 * USADO EN:   types/supabaseErp.ts, services/erp/productoService.ts,
 *             lib/productoSchema.ts, components/erp/productos/*
 * ---------------------------------------------------------------
 */

// Tipos que se pueden crear hoy (14_rpc_catalogo.sql). Talla y color y
// armado (caja surtida) llegan en la fase 2b.
export const TIPOS_PRODUCTO = ['presentacion', 'peso', 'medicamento', 'servicio'] as const;
export type TipoProducto = (typeof TIPOS_PRODUCTO)[number];
export type TipoProductoFila = TipoProducto | 'talla_color' | 'armado';

export const NOMBRE_TIPO: Record<TipoProductoFila, string> = {
  presentacion: 'Por unidad',
  peso: 'Por peso',
  medicamento: 'Medicamento',
  servicio: 'Servicio',
  talla_color: 'Talla y color',
  armado: 'Caja surtida',
};

export const AYUDA_TIPO: Record<TipoProducto, string> = {
  presentacion: 'Suelto, por caja, fardo o docena.',
  peso: 'Por libra, onza o quintal.',
  medicamento: 'Tabletas, jarabes y similares.',
  servicio: 'Envíos, recargas, reparaciones.',
};

// Lo que muestra el botón de ayuda de «¿Cómo se vende?».
export const EXPLICA_TIPO: Record<TipoProducto, string> = {
  presentacion: 'Para lo que se cuenta por piezas. Podrá venderlo suelto y también por caja o fardo; el inventario se descuenta solo.',
  peso: 'Para lo que se pesa en una balanza, como granos, carnes o verduras. Al vender se indica el peso y se calcula el precio.',
  medicamento: 'Para productos de farmacia. Se pide lote y vencimiento al recibirlos, y se vende primero lo que vence antes.',
  servicio: 'Para lo que se cobra pero no se guarda en bodega. No lleva existencia.',
};

// ---------------------------------------------------------------- filas
export const TIPOS_UNIDAD = ['conteo', 'peso', 'volumen', 'longitud', 'area', 'tiempo'] as const;
export type TipoUnidad = (typeof TIPOS_UNIDAD)[number];

export const NOMBRE_TIPO_UNIDAD: Record<TipoUnidad, string> = {
  conteo: 'Por cantidad',
  peso: 'Por peso',
  volumen: 'Por volumen',
  longitud: 'Por largo',
  area: 'Por área',
  tiempo: 'Por tiempo',
};

// Qué unidades tienen sentido para cada tipo de producto (15_unidades.sql).
export const UNIDADES_DEL_TIPO: Record<TipoProducto, TipoUnidad[]> = {
  presentacion: ['conteo', 'volumen', 'longitud', 'area'],
  peso: ['peso'],
  medicamento: ['conteo', 'volumen'],
  servicio: ['conteo', 'tiempo'],
};

export type UnitRow = { code: string; name: string; kind: TipoUnidad; decimals: number; sort_order: number };

export type ProductRow = {
  id: string;
  company_id: string;
  category_id: string | null;
  kind: TipoProductoFila;
  name: string;
  brand: string | null;
  base_unit: string;
  controls_expiry: boolean;
  sale_condition: 'libre' | 'receta';
  concentration?: string | null;
  pharmaceutical_form?: string | null;
  laboratory?: string | null;
  sanitary_registry?: string | null;
  archived: boolean;
  created_at: string;
};

export type ProductVariantRow = { id: string; company_id: string; product_id: string; sku: string; name: string; min_stock: number; archived: boolean };
// Lo que la app escribe directo (12_seguridad.sql da insert y update de name con catalogo.editar).
export type ProductVariantInsert = { company_id: string; product_id: string; sku: string; name: string };

export type PresentationRow = {
  id: string;
  company_id: string;
  product_id: string;
  name: string;
  factor: number;
  sellable: boolean;
  valid_to: string | null;
};

export type BarcodeRow = { id: string; company_id: string; code: string; presentation_id: string; variant_id: string | null; is_internal: boolean; valid_to: string | null };

// Un código vigente de una presentación (interno = generado por EVI). varianteId: de qué sabor es (null = de todos).
export interface CodigoBarras { id: string; codigo: string; interno: boolean; varianteId: string | null }

export type PriceRow = {
  id: string;
  company_id: string;
  price_list_id: string;
  presentation_id: string;
  variant_id: string | null;
  min_qty: number;
  price: number;
  valid_from: string;
  valid_to: string | null;
};

// ---------------------------------------------------------------- dominio
export interface PresentacionProducto {
  id: string;
  nombre: string;
  factor: number;
  codigos: string[];
  codigosDetalle: CodigoBarras[];
  // Precio vigente en la lista principal (1 unidad); null = sin precio.
  precio: number | null;
  // false = no aparece en Vender (se puede seguir comprando y contando).
  vendible: boolean;
}

// Un sabor (variante): cada uno lleva su existencia y su costo.
export interface Sabor { id: string; nombre: string; sku: string }

export interface Producto {
  id: string;
  nombre: string;
  marca: string | null;
  categoriaId: string | null;
  tipo: TipoProductoFila;
  unidad: string;
  sku: string;
  archivado: boolean;
  receta: boolean;
  // Variante principal: la existencia y el costo se llevan por variante.
  variantId: string;
  // Todos los sabores vigentes, el principal primero (uno solo = sin sabores).
  sabores: Sabor[];
  // Existencia mínima en unidad base (aviso de "bajo").
  minimo: number;
  // Pide lote y vencimiento al entrar (leche, medicinas…).
  vence: boolean;
  presentaciones: PresentacionProducto[];
}

export interface NuevaPresentacion {
  nombre: string;
  factor: number;
  codigo?: string;
  precio?: number;
}

export interface NuevoProducto {
  tipo: TipoProducto;
  nombre: string;
  marca?: string;
  categoriaId?: string;
  unidad: string;
  sku?: string;
  minimo: number;
  controlaVencimiento: boolean;
  farmacia?: {
    principioActivo?: string;
    concentracion?: string;
    forma?: string;
    laboratorio?: string;
    registroSanitario?: string;
    receta: boolean;
  };
  presentaciones: NuevaPresentacion[];
}
