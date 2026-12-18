/**
 * armarRecomendacion.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Convierte lo que falta comprar (lib/queComprar.ts) en las
 *            tarjetas de la Recomendación de compras: urgencia, ritmo
 *            de venta, existencia por ubicación y última compra.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta; aquí se decide qué tan
 *            urgente es cada producto y por qué, con una regla fija.
 *
 * DEPENDE DE: lib/queComprar.ts, lib/recomendacionCompras.ts
 * USADO EN:   hooks/useRecomendacionCompras.ts
 * ---------------------------------------------------------------
 */
import type { PorComprar } from '@/lib/queComprar';
import type { ProductoRecomendado, UrgenciaRecomendacion } from '@/lib/recomendacionCompras';
import type { Producto } from '@/types/catalogo';
import type { Existencia, Ubicacion } from '@/types/inventario';

/** El ritmo de venta se mide sobre los últimos 30 días. */
export const DIAS_VENTAS = 30;
/** Si la existencia alcanza para 7 días o menos, «se acaba en pocos días». */
const DIAS_POCOS = 7;

export interface UltimaCompraProducto {
  costo: number;
  proveedorId: string | null;
  proveedor: string | null;
  fecha: string;
}

export interface FuentesRecomendacion {
  existencias: Existencia[];
  ubicaciones: Ubicacion[];
  /** variante → unidades base vendidas en los últimos 30 días. */
  vendido: Map<string, number>;
  /** producto → su última compra. */
  ultimas: Map<string, UltimaCompraProducto>;
}

const vendidoDe = (p: Producto, vendido: Map<string, number>) =>
  [...new Set([p.variantId, ...p.sabores.map((s) => s.id)])].reduce((t, v) => t + (vendido.get(v) ?? 0), 0);

function urgenciaDe(total: number, dias: number | null): UrgenciaRecomendacion {
  if (total <= 0) return 'agotado';
  return dias !== null && dias <= DIAS_POCOS ? 'pocos_dias' : 'bajo_minimo';
}

function motivoDe(x: PorComprar, urgencia: UrgenciaRecomendacion, ventas: number, dias: number | null): string {
  const u = x.producto.unidad;
  if (urgencia === 'agotado') {
    return ventas > 0 ? `No hay existencia. Se vendieron ${ventas} ${u} en los últimos ${DIAS_VENTAS} días.`
      : `No hay existencia y no tuvo ventas en los últimos ${DIAS_VENTAS} días.`;
  }
  if (urgencia === 'pocos_dias') return `Al ritmo de ${ventas} ${u} en ${DIAS_VENTAS} días, la existencia alcanza para unos ${dias} días.`;
  return `Hay ${x.existencia} ${u}, por debajo del mínimo de ${x.minimo}.`;
}

function porLugar(e: Existencia | undefined, ubicaciones: Ubicacion[]) {
  if (!e) return [];
  return ubicaciones.map((u) => ({ ubicacion: u.nombre, cantidad: e.porUbicacion[u.id] ?? 0 }));
}

function armarUno(x: PorComprar, f: FuentesRecomendacion, existencia: Existencia | undefined): ProductoRecomendado {
  const ventas = vendidoDe(x.producto, f.vendido);
  const dias = ventas > 0 ? Math.floor(x.existencia / (ventas / DIAS_VENTAS)) : null;
  const urgencia = urgenciaDe(x.existencia, dias);
  const ultima = f.ultimas.get(x.producto.id);
  const factor = x.presentacion?.factor ?? 1;
  // Sin compras anteriores se estima con el costo promedio (como el costo sugerido al recibir).
  const costoBase = ultima?.costo ?? (existencia && existencia.costo > 0 ? existencia.costo : null);
  return {
    productoId: x.producto.id, nombre: x.producto.nombre, unidadBase: x.producto.unidad, urgencia,
    existenciaTotal: x.existencia, existenciaPorLugar: porLugar(existencia, f.ubicaciones), minimo: x.minimo,
    enRuta: x.enCamino, ventas30Dias: ventas, diasRestantes: dias,
    presentacionSugerida: x.presentacion?.nombre ?? null, factorPresentacion: factor, cantidadSugerida: x.sugerido,
    ultimoCostoPresentacion: costoBase === null ? null : Math.round(costoBase * factor * 100) / 100,
    ultimoProveedorId: ultima?.proveedorId ?? null, ultimoProveedorNombre: ultima?.proveedor ?? null,
    fechaUltimaCompra: ultima?.fecha || null, motivo: motivoDe(x, urgencia, ventas, dias),
  };
}

/** Solo lo que todavía hace falta pedir: si lo que viene en ruta ya cubre el mínimo, no aparece. */
export function armarRecomendacion(lista: PorComprar[], f: FuentesRecomendacion): ProductoRecomendado[] {
  const existencia = new Map(f.existencias.map((e) => [e.producto.id, e]));
  return lista.filter((x) => x.sugerido > 0).map((x) => armarUno(x, f, existencia.get(x.producto.id)));
}
