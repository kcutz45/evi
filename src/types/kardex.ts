/**
 * kardex.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos del Kardex: filas de stock_moves y de los documentos
 *            que los originan, y la fila que pinta la app (qué pasó,
 *            cuánto entró o salió y con cuánto quedó).
 *
 * POR QUÉ EXISTE: El Kardex es la historia de cada producto. Se lee de
 *            stock_moves (03_inventario.sql), que solo escriben los
 *            documentos confirmados: nunca se edita ni se borra.
 *
 * USADO EN:   types/supabaseErp.ts, services/erp/kardexService.ts,
 *             lib/kardex.ts, components/erp/kardex/*
 * ---------------------------------------------------------------
 */
import type { Producto } from './catalogo';
import type { Existencia, LoteExistencia, Ubicacion } from './inventario';

// ------------------------------------------------------------- filas
export type StockMoveRow = {
  id: number; company_id: string; variant_id: string; lot_id: string | null;
  from_location_id: string; to_location_id: string; quantity: number; unit_cost: number;
  document_type: string; document_id: string; moved_at: string; note: string | null;
};
export type InventoryDocumentRow = { id: string; company_id: string; kind: string; number: string | null; reason: string | null };
// Ventas y recepciones: aquí solo importa su número.
export type DocumentoNumeroRow = { id: string; company_id: string; number: string | null };

// ----------------------------------------------------------- dominio
// Lo que se ve al abrir un movimiento: a quién se vendió (y su ticket) o
// a quién se compró.
export type DetalleMovimiento =
  | { tipo: 'venta'; ventaId: string; numero: string | null; cliente: string; total: number;
      pago: 'pendiente' | 'parcial' | 'pagada'; lineas: string[] }
  | { tipo: 'compra'; proveedor: string };

// Un movimiento con nombres en vez de ids (lo arma el servicio).
export interface MovimientoKardex {
  id: number;
  fecha: string;
  documento: string;
  deId: string;
  de: string;
  aId: string;
  a: string;
  cantidad: number;
  costo: number;
  lote: string | null;
  nota: string | null;
  detalle: DetalleMovimiento | null;
}

// Lo que pinta la app: entra o sale de las ubicaciones reales (tienda,
// bodega). Un traslado entre ellas no cambia el saldo.
export interface FilaKardex extends MovimientoKardex {
  entrada: number;
  salida: number;
  traslado: boolean;
  saldo: number;
}

// Todo lo que muestra la pantalla del Kardex de un producto.
export interface DatosKardex {
  producto: Producto | null;
  existencia: Existencia | null;
  ubicaciones: Ubicacion[];
  lotes: LoteExistencia[];
  filas: FilaKardex[];
}
