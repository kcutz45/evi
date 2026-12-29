/**
 * revisarEntrega.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Revisar lo que llega contra el ticket: los renglones (todo empieza
 *            como llegado), qué les falta y lo que se manda a la base.
 *
 * POR QUÉ EXISTE: Quien revisa solo dice cuánto llegó y su lote; el producto y el costo
 *            son los de la compra (review_purchase_order, 60_compra_en_ruta.sql).
 *
 * DEPENDE DE: lib/pedidos.ts, lib/lotes.ts, lib/formatCurrency.ts, lib/catalogo.ts, lib/sabores.ts
 * USADO EN:   hooks/useRevisarEntrega.ts, components/erp/compras/revisar/*
 * ---------------------------------------------------------------
 */
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { hoyGT } from '@/lib/dates';
import { leerNumero } from '@/lib/formatCurrency';
import { codigoLotePendiente } from '@/lib/lotes';
import { pendienteDe } from '@/lib/pedidos';
import { nombreConSabor } from '@/lib/sabores';
import { nuevoUuid } from '@/lib/uuid';
import type { Producto } from '@/types/catalogo';
import type { LineaPedido, Pedido } from '@/types/pedidos';
import type { Json } from '@/types/supabaseErp';

export interface RenglonRevision {
  clave: string;
  cantidad: string;
  lote: string;
  vence: string;
  // Código para completarlo después; fijo, para que reintentar mande lo mismo.
  pendiente: string;
}

// Una línea de la compra; varios renglones si vino en varios lotes.
export interface LineaRevision {
  linea: LineaPedido;
  producto: Producto | undefined;
  nombre: string;
  // «fardos», «caja»…
  presentacion: string;
  esperado: number;
  renglones: RenglonRevision[];
}

export const renglonNuevo = (cantidad: string): RenglonRevision => ({ clave: nuevoUuid(), cantidad, lote: '', vence: '', pendiente: codigoLotePendiente() });

export function lineasRevision(pedido: Pedido, porVariante: Map<string, Producto>): LineaRevision[] {
  return pedido.lineas.filter((l) => pendienteDe(l) > 0).map((linea) => {
    const producto = porVariante.get(linea.variantId);
    const presentacion = producto?.presentaciones.find((x) => x.id === linea.presentacionId)?.nombre ?? 'unidad';
    const esperado = pendienteDe(linea);
    return {
      linea, producto, esperado, nombre: producto ? nombreConSabor(producto, linea.variantId) : 'Producto archivado',
      presentacion: enPlural(esperado, nombrePresentable(presentacion).toLowerCase()), renglones: [renglonNuevo(String(esperado))],
    };
  });
}

// Vacío o 0 = no llegó.
const esCero = (texto: string) => texto.trim() === '' || Number(texto) === 0;
const cantidadDe = (r: RenglonRevision) => (esCero(r.cantidad) ? 0 : leerNumero(r.cantidad) ?? 0);
export const llegoDe = (l: LineaRevision) => l.renglones.reduce((t, r) => t + cantidadDe(r), 0);
export const noLlegoDe = (l: LineaRevision) => Math.max(0, l.esperado - llegoDe(l));

function faltaEnRenglon(r: RenglonRevision, producto: Producto | undefined): string | null {
  if (esCero(r.cantidad)) return null;
  const cantidad = leerNumero(r.cantidad);
  if (cantidad === null) return 'Ingrese la cantidad solo con números.';
  if (producto?.tipo !== 'peso' && !Number.isInteger(cantidad)) return 'Se reciben enteras.';
  if (producto?.vence && !r.lote.trim() !== !r.vence) return 'Anote lote y vencimiento juntos, o deje los dos vacíos.';
  if (r.vence && r.vence < hoyGT()) return 'Esa fecha ya pasó: lo vencido no entra al inventario.';
  return null;
}

export function faltaEnLinea(l: LineaRevision): string | null {
  const propia = l.renglones.map((r) => faltaEnRenglon(r, l.producto)).find(Boolean);
  if (propia) return propia;
  return llegoDe(l) > l.esperado ? `Se esperan ${l.esperado}: no puede recibir más de lo comprado.` : null;
}

export function faltaEnRevision(lineas: LineaRevision[], ubicacionId: string): string | null {
  if (lineas.some(faltaEnLinea)) return 'Revise los productos marcados.';
  if (lineas.every((l) => llegoDe(l) === 0)) return 'Indique al menos un producto que llegó. Si no llegó nada, déjelo en Por recibir.';
  return ubicacionId ? null : 'Seleccione dónde se guarda.';
}

export function aPayloadRevision(pedidoId: string, ubicacionId: string, lineas: LineaRevision[]): Json {
  return {
    order_id: pedidoId, location_id: ubicacionId,
    lines: lineas.flatMap((l) => l.renglones.filter((r) => cantidadDe(r) > 0).map((r) => ({
      order_line_id: l.linea.id, quantity: cantidadDe(r),
      lot_code: l.producto?.vence && !r.lote.trim() ? r.pendiente : r.lote.trim().toUpperCase() || null, expiry_date: r.vence || null,
    }))),
  };
}
