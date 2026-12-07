/**
 * sabores.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas de los sabores (variantes) de un producto: leer la
 *            lista que se escribe («Nachbx, QSF Chil, Chich BBQ»), qué
 *            se renombra y qué se crea, y cómo se nombra cada sabor.
 *
 * POR QUÉ EXISTE: Un producto madre como «Golosina Señorial Q1» tiene un
 *            precio y muchos sabores, cada uno con su existencia. Al
 *            crearlo nace con un solo sabor que se llama igual que el
 *            producto: el primer sabor que se escribe le pone nombre a
 *            ese, en vez de dejar un sabor «Golosina Señorial Q1».
 *
 * DEPENDE DE: types/catalogo.ts, lib/constants.ts
 * USADO EN:   hooks/useFichaProducto.ts, services/erp/saborService.ts, lib/recepcion*.ts,
 *             lib/pedidos.ts, lib/lotes.ts, hooks/usePedidos.ts,
 *             components/erp/productos/SaboresProducto.tsx,
 *             components/erp/compras/recepcion/*
 * ---------------------------------------------------------------
 */
import { MAX_LARGO_SABOR } from '@/lib/constants';
import type { Producto } from '@/types/catalogo';
import type { Existencia } from '@/types/inventario';

export interface CambioSabores {
  renombrar: { id: string; nombre: string } | null;
  nuevos: string[];
  // Base del SKU de cada sabor nuevo (el del producto).
  baseSku: string;
}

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

// Todavía tiene el único sabor con que nació (nombre igual al producto).
const sinNombrar = (p: Producto) => p.sabores.length === 1 && p.sabores[0]?.nombre.trim().toLowerCase() === p.nombre.trim().toLowerCase();

// Separados por coma o renglón; sin repetidos (ni con los que ya hay).
function leerNombres(texto: string, existentes: string[]): string[] {
  const vistos = new Set(existentes.map((n) => n.trim().toLowerCase()));
  return texto.split(/[,\n]/).map((n) => n.trim().replace(/\s+/g, ' ')).filter((n) => {
    const clave = n.toLowerCase();
    if (!n || vistos.has(clave)) return false;
    vistos.add(clave);
    return true;
  });
}

// El SKU del sabor: el del producto con un número (P-0042-03), después del más alto
// que ya exista, contando los archivados (el SKU es único en la base).
export function skusNuevos(base: string, existentes: string[], cuantos: number): string[] {
  const prefijo = `${base}-`;
  const usados = existentes.filter((s) => s.startsWith(prefijo)).map((s) => Number(s.slice(prefijo.length))).filter(Number.isInteger);
  const desde = Math.max(1, ...usados) + 1;
  return Array.from({ length: cuantos }, (_, i) => `${prefijo}${String(desde + i).padStart(2, '0')}`);
}

export function cambioSabores(p: Producto, texto: string): CambioSabores | { error: string } {
  const primero = p.sabores[0];
  if (!primero) return { error: 'Este producto no tiene variante principal. Avisá a soporte.' };
  const nombrar = sinNombrar(p);
  const nombres = leerNombres(texto, nombrar ? [] : p.sabores.map((s) => s.nombre));
  if (nombres.length === 0) return { error: 'Escribí el sabor nuevo (o varios separados por coma). Si ya está en la lista, no se repite.' };
  if (nombres.some((n) => n.length > MAX_LARGO_SABOR)) return { error: `Cada sabor puede tener hasta ${MAX_LARGO_SABOR} letras.` };
  const [nombrePrimero, ...resto] = nombres;
  const aCrear = nombrar ? resto : nombres;
  return {
    renombrar: nombrar && nombrePrimero ? { id: primero.id, nombre: nombrePrimero } : null,
    nuevos: aCrear, baseSku: p.sku || primero.sku,
  };
}
