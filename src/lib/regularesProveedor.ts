/**
 * regularesProveedor.ts
 *
 * PROPÓSITO:  De las compras a un proveedor, qué productos se le compran seguido, con
 *             el último costo y la presentación en que se compró.
 * POR QUÉ EXISTE: Al elegir proveedor se propone lo de siempre para agregarlo con un toque.
 * DEPENDE DE: types/historialCompras.ts, types/catalogo.ts
 * USADO EN:   hooks/useRegularesProveedor.ts
 */
import type { Producto } from '@/types/catalogo';
import type { CompraProveedor } from '@/types/historialCompras';

export interface ProductoRegular {
  producto: Producto;
  presentacionId: string | undefined;
  presentacion: string;
  costo: number;
  fecha: string;
  // En cuántas compras distintas aparece.
  veces: number;
}

const MAX_REGULARES = 12;

// compras llega de la más nueva a la más vieja: el primer renglón visto trae el último costo.
export function productosRegulares(compras: CompraProveedor[], productos: Producto[]): ProductoRegular[] {
  const porId = new Map(productos.filter((p) => !p.archivado).map((p) => [p.id, p]));
  const mapa = new Map<string, ProductoRegular>();
  for (const c of compras) {
    const contados = new Set<string>();
    for (const r of c.renglones) {
      const producto = porId.get(r.productoId);
      if (!producto || r.bonificacion || contados.has(r.productoId)) continue;
      contados.add(r.productoId);
      const antes = mapa.get(r.productoId);
      const presentacionId = producto.presentaciones.find((x) => r.clave.endsWith(`|${x.id}`))?.id;
      mapa.set(r.productoId, antes
        ? { ...antes, veces: antes.veces + 1 }
        : { producto, presentacionId, presentacion: r.presentacion, costo: r.costo, fecha: c.fecha, veces: 1 });
    }
  }
  return [...mapa.values()].sort((a, b) => b.veces - a.veces || b.fecha.localeCompare(a.fecha)).slice(0, MAX_REGULARES);
}
