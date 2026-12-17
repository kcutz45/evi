/**
 * movimientos.ts (types)
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos del historial de movimientos de inventario: cada
 *            documento (compra, venta, ajuste, merma, traslado,
 *            inventario inicial) con sus productos.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) «ver cada uno de los
 *            movimientos» además de hacerlos. stock_moves guarda una fila
 *            por producto; la pantalla los muestra juntos por documento.
 *
 * USADO EN:   lib/movimientos.ts, services/erp/movimientosService.ts,
 *             hooks/useMovimientos.ts, components/erp/inventario/historial/*
 * ---------------------------------------------------------------
 */
export type ClaseMovimiento = 'compra' | 'venta' | 'ajuste' | 'merma' | 'traslado' | 'inicial' | 'otro';
export type FiltroMovimientos = Exclude<ClaseMovimiento, 'otro'> | 'todos';

// Una fila de stock_moves ya con nombres (la arma el servicio).
export interface MovimientoPlano {
  id: number;
  clave: string;            // document_type:document_id
  clase: ClaseMovimiento;
  documento: string;        // «Merma ME-000002»
  fecha: string;
  nota: string | null;
  producto: string;
  productoId: string;
  sabor: string | null;     // solo si el producto tiene más de uno
  unidad: string;           // la unidad base: «unidad», «libra»
  cantidad: number;
  de: string;
  a: string;
  // +cantidad si entró a Tienda/Bodega, −cantidad si salió, 0 si fue entre ellas.
  cambio: number;
}

export interface LineaMovimiento {
  id: number;
  producto: string;
  productoId: string;
  sabor: string | null;
  unidad: string;
  cantidad: number;
  de: string;
  a: string;
  cambio: number;
}

export interface DocumentoMovimiento {
  clave: string;
  clase: ClaseMovimiento;
  documento: string;
  fecha: string;
  nota: string | null;
  lineas: LineaMovimiento[];
  entra: number;
  sale: number;
}
