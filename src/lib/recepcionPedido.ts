/**
 * recepcionPedido.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Pasar un pedido a líneas de recepción: lo que falta por
 *            llegar de cada producto, con el precio pedido (con IVA si
 *            el proveedor es régimen general), sus bonificaciones y el
 *            enlace a cada línea del pedido.
 *
 * POR QUÉ EXISTE: docs/ERP_PEDIDOS.md, paso D. Recibir contra el pedido
 *            evita volver a escribir todo: se corrige solo lo que llegó
 *            distinto (de menos, de más o en otra presentación).
 *
 * DEPENDE DE: lib/recepcion.ts, lib/pedidos.ts
 * USADO EN:   hooks/useRecepcion.ts
 * ---------------------------------------------------------------
 */
import { pendienteDe } from '@/lib/pedidos';
import { factorIva, lineaRecepcion } from '@/lib/recepcion';
import { porSabor } from '@/lib/sabores';
import type { Producto } from '@/types/catalogo';
import type { Bonificacion, LineaRecepcion } from '@/types/compras';
import type { Existencia } from '@/types/inventario';
import type { Pedido } from '@/types/pedidos';
import { nuevoUuid } from '@/lib/uuid';

// Las bonificaciones pedidas que faltan, colgadas de su línea pagada.
function bonosDe(pedido: Pedido, lineaId: string, porVariante: Map<string, Producto>): Bonificacion[] {
  return pedido.lineas.filter((b) => b.de === lineaId && pendienteDe(b) > 0).flatMap((b) => {
    const p = porVariante.get(b.variantId);
    if (!p) return [];
    return [{
      clave: nuevoUuid(), productoId: p.id, presentacionId: b.presentacionId, varianteId: b.variantId, cantidad: String(pendienteDe(b)),
      lote: '', vence: '', pedido: { lineaId: b.id, presentacionId: b.presentacionId, varianteId: b.variantId, pedidas: b.cantidad },
    }];
  });
}

// Solo lo que falta; lo ya recibido en otra entrega no se vuelve a pedir.
export function lineasDesdePedido(pedido: Pedido, productos: Producto[], existencias: Existencia[], conIva: boolean): LineaRecepcion[] {
  const porVariante = porSabor(productos);
  const existencia = new Map(existencias.map((e) => [e.producto.id, e]));
  return pedido.lineas.filter((l) => !l.bonificacion).flatMap((l) => {
    const producto = porVariante.get(l.variantId);
    const falta = pendienteDe(l);
    if (!producto || falta <= 0) return [];
    // El costo sale del pedido (abajo), no del sugerido.
    const base = lineaRecepcion(producto, existencia.get(producto.id), undefined, l.presentacionId);
    return [{
      ...base, varianteId: l.variantId, cantidad: String(falta), costo: (l.costo * factorIva(conIva)).toFixed(2), costoAuto: false,
      bonificaciones: bonosDe(pedido, l.id, porVariante),
      pedido: { lineaId: l.id, presentacionId: l.presentacionId, varianteId: l.variantId, pedidas: l.cantidad },
    }];
  });
}

// Productos del pedido que ya no están en el catálogo (archivados): se avisan.
export const sinProducto = (pedido: Pedido, productos: Producto[]) => {
  const variantes = porSabor(productos);
  return pedido.lineas.filter((l) => pendienteDe(l) > 0 && !variantes.has(l.variantId)).length;
};
