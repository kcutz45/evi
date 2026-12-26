/**
 * sabores.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas de los sabores (variantes) de un producto al vender,
 *            comprar y contar: cómo se nombra cada uno, de qué variante se
 *            habla y cuánto cuesta y hay de cada uno.
 *
 * POR QUÉ EXISTE: Un producto madre como «Golosina Señorial Q1» tiene un
 *            precio y muchos sabores, cada uno con su existencia. Agregar
 *            y corregir variantes vive en lib/variantes.ts (45).
 *
 * DEPENDE DE: types/catalogo.ts, types/inventario.ts
 * USADO EN:   services/erp/precioService.ts, lib/recepcion*.ts,
 *             lib/pedidos.ts, lib/lotes.ts, hooks/usePedidos.ts,
 *             components/erp/compras/recepcion/*
 * ---------------------------------------------------------------
 */
import type { Producto } from '@/types/catalogo';
import type { Existencia } from '@/types/inventario';

export const conSabores = (p: Producto) => p.sabores.length > 1;

// «Golosina Señorial Q1 · Nachbx»; sin sabores, solo el producto.
export function nombreConSabor(p: Producto, varianteId: string | undefined): string {
  const sabor = conSabores(p) ? p.sabores.find((s) => s.id === varianteId) : undefined;
  return sabor ? `${p.nombre} · ${sabor.nombre}` : p.nombre;
}

// Cada sabor (variante) apunta a su producto: un pedido o un lote trae la variante.
export const porSabor = (productos: Producto[]) =>
  new Map(productos.flatMap((p) => (p.sabores.length ? p.sabores.map((s) => [s.id, p] as const) : [[p.variantId, p] as const])));

// La variante que se manda a la base: el sabor elegido o, si no hay sabores, la principal.
export const varianteDe = (p: Producto | undefined, varianteId: string | undefined) =>
  (p && conSabores(p) ? varianteId ?? '' : p?.sabores[0]?.id ?? p?.variantId ?? '');

type CostoFila = { variant_id: string; avg_cost: number | string; last_cost: number | string };
type NivelFila = { variant_id: string; quantity: number | string };

// Costo por unidad del producto con todos sus sabores: el de cada sabor pesado por
// su existencia (el sabor bonificado cuesta menos). Sin existencia, el del primero.
export function costoDeSabores(costos: CostoFila[], niveles: NivelFila[]): { promedio: number; ultimo: number } {
  const hay = new Map<string, number>();
  niveles.forEach((n) => hay.set(n.variant_id, (hay.get(n.variant_id) ?? 0) + Number(n.quantity)));
  const total = costos.reduce((t, c) => t + (hay.get(c.variant_id) ?? 0), 0);
  const pesado = (campo: 'avg_cost' | 'last_cost') => (total > 0
    ? costos.reduce((t, c) => t + Number(c[campo]) * (hay.get(c.variant_id) ?? 0), 0) / total
    : Number(costos[0]?.[campo] ?? 0));
  return { promedio: pesado('avg_cost'), ultimo: pesado('last_cost') };
}

// Cuánto hay en una ubicación: del sabor elegido si el producto tiene varios; si no, todo.
export function hayDeSabor(e: Existencia | undefined, varianteId: string | undefined, ubicacion: string): number {
  if (!e) return 0;
  return (conSabores(e.producto) ? e.porSabor[varianteDe(e.producto, varianteId)]?.[ubicacion] : e.porUbicacion[ubicacion]) ?? 0;
}
