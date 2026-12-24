/**
 * queComprar.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La lista de «Qué comprar»: cada producto bajo su mínimo,
 *            cuánto hay, cuánto ya viene en pedidos abiertos, cuánto
 *            falta y cuánto conviene pedir en la presentación más grande.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) ir al proveedor con la
 *            lista de lo que hace falta según la bodega. Lo que ya viene
 *            en camino se resta para no pedirlo dos veces.
 *
 * DEPENDE DE: lib/pedidos.ts, types/inventario.ts, types/pedidos.ts
 * USADO EN:   hooks/useRecomendacionCompras.ts, app/(erp)/compras/directa, app/(erp)/compras/pedidos/nuevo
 * ---------------------------------------------------------------
 */
import { estaAbierto, pendienteDe } from '@/lib/pedidos';
import type { PresentacionProducto, Producto } from '@/types/catalogo';
import type { Existencia } from '@/types/inventario';
import type { Pedido } from '@/types/pedidos';

export interface PorComprar {
  producto: Producto;
  existencia: number;
  minimo: number;
  /** En unidad base, lo que falta recibir de pedidos abiertos. */
  enCamino: number;
  /** En unidad base: lo que falta para llegar al mínimo, ya restado lo que viene. */
  falta: number;
  /** La presentación en que se sugiere pedir (la más grande) y cuántas. */
  presentacion: PresentacionProducto | null;
  sugerido: number;
}

/** presentación → producto, para saber de qué producto es cada línea de pedido. */
function productoPorPresentacion(productos: Producto[]): Map<string, { producto: Producto; factor: number }> {
  const mapa = new Map<string, { producto: Producto; factor: number }>();
  productos.forEach((p) => p.presentaciones.forEach((x) => mapa.set(x.id, { producto: p, factor: x.factor })));
  return mapa;
}

/** Unidades base que todavía faltan por llegar de cada producto, en pedidos abiertos. */
export function enCaminoPorProducto(pedidos: Pedido[], productos: Producto[]): Map<string, number> {
  const porPres = productoPorPresentacion(productos);
  const total = new Map<string, number>();
  pedidos.filter(estaAbierto).forEach((pedido) => pedido.lineas.forEach((l) => {
    const de = porPres.get(l.presentacionId);
    if (!de) return;
    total.set(de.producto.id, (total.get(de.producto.id) ?? 0) + pendienteDe(l) * de.factor);
  }));
  return total;
}

const masGrande = (p: Producto) =>
  p.presentaciones.reduce<PresentacionProducto | null>((m, x) => (x.factor > (m?.factor ?? 0) ? x : m), null);

/** Lo que hace falta, lo más urgente primero (agotados, luego lo que más falta en proporción). */
export function listaQueComprar(existencias: Existencia[], pedidos: Pedido[], productos: Producto[]): PorComprar[] {
  const viene = enCaminoPorProducto(pedidos, productos);
  return existencias
    .filter((e) => e.bajo)
    .map((e) => {
      const enCamino = viene.get(e.producto.id) ?? 0;
      const falta = Math.max(0, e.producto.minimo - e.total - enCamino);
      const presentacion = masGrande(e.producto);
      const sugerido = presentacion && falta > 0 ? Math.ceil(falta / presentacion.factor) : 0;
      return { producto: e.producto, existencia: e.total, minimo: e.producto.minimo, enCamino, falta, presentacion, sugerido };
    })
    .sort((a, b) => a.existencia / a.minimo - b.existencia / b.minimo);
}

/** Lo que el pedido nuevo recibe por la dirección: «id:cantidad,id:cantidad». */
export function leerProductosPedidos(texto: string | null): { id: string; cantidad: number }[] {
  if (!texto) return [];
  return texto.split(',').flatMap((parte) => {
    const [id, cantidad] = parte.split(':');
    const n = Number(cantidad);
    return id && Number.isFinite(n) && n > 0 ? [{ id, cantidad: n }] : [];
  });
}
