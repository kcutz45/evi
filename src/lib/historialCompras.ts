/**
 * historialCompras.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Totales, días con compras y productos principales de un historial.
 *
 * POR QUÉ EXISTE: Son cuentas puras: la pantalla solo las pinta.
 *
 * DEPENDE DE:lib/fiado.ts, types/historialCompras.ts
 * USADO EN:  components/erp/clientes/ficha
 * ---------------------------------------------------------------
 */
import { sumarMontos } from './fiado';
import type { CompraHistorial, ProductoComprado } from '@/types/historialCompras';

export interface TotalesCompras { total: number; compras: number; promedio: number; pendiente: number; ultima: string | null }

// compras llega de la más nueva a la más vieja.
export function totalesCompras(compras: CompraHistorial[]): TotalesCompras {
  const total = sumarMontos(compras.map((c) => c.total));
  return {
    total, compras: compras.length, promedio: compras.length > 0 ? total / compras.length : 0,
    pendiente: sumarMontos(compras.map((c) => c.pendiente)), ultima: compras[0]?.fecha ?? null,
  };
}

export function comprasPorDia(compras: CompraHistorial[]): { fecha: string; total: number }[] {
  const dias = new Map<string, number>();
  compras.forEach((c) => dias.set(c.fecha, (dias.get(c.fecha) ?? 0) + c.total));
  return [...dias.entries()].map(([fecha, total]) => ({ fecha, total }));
}

// Lo que más dinero suma, primero.
export function productosDeCompras(compras: CompraHistorial[]): ProductoComprado[] {
  const mapa = new Map<string, ProductoComprado>();
  for (const c of compras) {
    const vistos = new Set<string>();
    for (const r of c.renglones) {
      const p = mapa.get(r.clave) ?? { clave: r.clave, descripcion: r.descripcion, presentacion: r.presentacion, cantidad: 0, total: 0, veces: 0 };
      const primera = !vistos.has(r.clave);
      vistos.add(r.clave);
      mapa.set(r.clave, { ...p, cantidad: p.cantidad + r.cantidad, total: p.total + r.total, veces: p.veces + (primera ? 1 : 0) });
    }
  }
  return [...mapa.values()].sort((a, b) => b.total - a.total);
}

export const textoDeCompra = (c: CompraHistorial) => `${c.numero ?? ''} ${c.renglones.map((r) => r.descripcion).join(' ')}`;
