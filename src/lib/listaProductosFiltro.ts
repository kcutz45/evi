/**
 * listaProductosFiltro.ts
 *
 * PROPÓSITO:  Estado de cada producto (con existencia, agotado, sin precio), los
 *             indicadores que lo cuentan y el orden de las columnas.
 * POR QUÉ EXISTE: La lista de Productos filtra tocando un indicador; las cuentas
 *             quedan aquí, fuera de los componentes.
 * DEPENDE DE: lib/inventario.ts, lib/catalogo.ts
 * USADO EN:   components/erp/productos/ListaProductos.tsx y productos/lista/*
 */
import { precioDesde } from '@/lib/catalogo';
import { llevaExistencia } from '@/lib/inventario';
import type { Producto } from '@/types/catalogo';

export type EstadoLista = 'todos' | 'con_existencia' | 'agotado' | 'sin_precio';
export type Existencias = Map<string, number> | null;

export const sinAlgunPrecio = (p: Producto): boolean => p.presentaciones.some((x) => x.precio === null);

function pasa(p: Producto, estado: EstadoLista, existencias: Existencias): boolean {
  if (estado === 'todos') return true;
  if (estado === 'sin_precio') return sinAlgunPrecio(p);
  if (!existencias || !llevaExistencia(p)) return false;
  const hay = (existencias.get(p.id) ?? 0) > 0;
  return estado === 'agotado' ? !hay : hay;
}

export const filtrarPorEstado = (productos: Producto[], estado: EstadoLista, existencias: Existencias): Producto[] =>
  productos.filter((p) => pasa(p, estado, existencias));

export type ColumnaOrden = 'nombre' | 'existencia' | 'precio';
export interface OrdenLista { columna: ColumnaOrden; ascendente: boolean }

// Sin precio o sin existencia que contar: siempre al final, en cualquier sentido.
function valorDe(p: Producto, columna: ColumnaOrden, existencias: Existencias): number | null {
  if (columna === 'precio') return precioDesde(p);
  return llevaExistencia(p) ? existencias?.get(p.id) ?? 0 : null;
}

export function ordenarProductos(productos: Producto[], orden: OrdenLista | null, existencias: Existencias): Producto[] {
  if (!orden) return productos;
  const sentido = orden.ascendente ? 1 : -1;
  return [...productos].sort((a, b) => {
    if (orden.columna === 'nombre') return a.nombre.localeCompare(b.nombre, 'es') * sentido;
    const [x, y] = [valorDe(a, orden.columna, existencias), valorDe(b, orden.columna, existencias)];
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    return (x - y) * sentido;
  });
}
