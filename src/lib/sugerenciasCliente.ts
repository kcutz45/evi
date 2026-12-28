/**
 * sugerenciasCliente.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Qué suele llevar un cliente: cuenta en cuántas de sus compras
 *            recientes aparece cada producto y en qué presentación.
 *
 * POR QUÉ EXISTE: El dueño (28-dic-2026) pidió sugerir lo que el cliente lleva seguido y
 *            todavía no va en la venta, en vez de «más vendidos».
 *
 * DEPENDE DE: nada
 * USADO EN:   services/erp/sugerenciaClienteService.ts
 * ---------------------------------------------------------------
 */
export interface RenglonComprado { ventaId: string; productoId: string; presentacionId: string }
export interface Costumbre { productoId: string; presentacionId: string; veces: number; de: number }

// Una sola vez no es costumbre.
const MINIMO_VECES = 2;

function masUsada(presentaciones: string[]): string {
  const cuenta = new Map<string, number>();
  for (const p of presentaciones) cuenta.set(p, (cuenta.get(p) ?? 0) + 1);
  return [...cuenta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
}

export function costumbresDe(renglones: RenglonComprado[], ventas: number): Costumbre[] {
  const porProducto = new Map<string, RenglonComprado[]>();
  for (const r of renglones) porProducto.set(r.productoId, [...(porProducto.get(r.productoId) ?? []), r]);
  return [...porProducto.entries()]
    .map(([productoId, rs]) => ({
      productoId, presentacionId: masUsada(rs.map((r) => r.presentacionId)), veces: new Set(rs.map((r) => r.ventaId)).size, de: ventas,
    }))
    .filter((c) => c.veces >= MINIMO_VECES)
    .sort((a, b) => b.veces - a.veces);
}
