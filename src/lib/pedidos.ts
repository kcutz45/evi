/**
 * pedidos.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas de los pedidos a proveedores: cómo se dice cada
 *            estado, qué falta por llegar, qué pedido va atrasado, qué le
 *            se repite en el pedido nuevo y el payload de
 *            confirm_purchase_order (con sus bonificaciones).
 *
 * POR QUÉ EXISTE: docs/ERP_PEDIDOS.md, paso D. El precio se anota como
 *            en la recepción (con IVA si el proveedor es régimen
 *            general) y a la base va sin IVA, igual que lib/recepcion.ts.
 *
 * DEPENDE DE: lib/recepcion.ts, lib/calendarioPedidos.ts, lib/formatCurrency.ts
 * USADO EN:   hooks/usePedidos.ts, hooks/usePedidoNuevo.ts,
 *             lib/recepcionPedido.ts, components/erp/compras/pedidos/*
 * ---------------------------------------------------------------
 */
import { sumarDias } from '@/lib/calendarioPedidos';
import { leerMonto, leerNumero } from '@/lib/formatCurrency';
import { factorIva } from '@/lib/recepcion';
import { varianteDe } from '@/lib/sabores';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion, Proveedor } from '@/types/compras';
import type { EstadoPedido, LineaPedido, Pedido } from '@/types/pedidos';
import type { Json } from '@/types/supabaseErp';

export const TEXTO_ESTADO_PEDIDO: Record<EstadoPedido, string> = {
  borrador: 'Borrador',
  confirmada: 'Pedido',
  recibida_parcial: 'Llegó una parte',
  recibida: 'Recibido',
  cerrada: 'Cerrado',
  anulada: 'Anulado',
};

export const estaAbierto = (p: Pedido) => p.estado === 'confirmada' || p.estado === 'recibida_parcial';
export const atrasado = (p: Pedido, hoy: string) => estaAbierto(p) && p.llega < hoy;
export const pendienteDe = (l: LineaPedido) => Math.max(0, l.cantidad - l.recibido - l.resuelto);
// Lo pagado que falta (las bonificaciones no dejan el pedido abierto).
export const faltanPagadas = (p: Pedido) => p.lineas.filter((l) => !l.bonificacion && pendienteDe(l) > 0).length;

// Cuándo llega lo que se pide hoy, según los días del proveedor.
export const llegadaSugerida = (p: Proveedor | undefined, hoy: string) => sumarDias(hoy, p?.pedido.entregaEn ?? 1);

// Lo que se espera pagar (sin IVA), con 2 decimales.
export const valorPedido = (p: Pedido) =>
  Math.round(p.lineas.reduce((t, l) => t + l.cantidad * l.costo, 0) * 100) / 100;

// Lo comprado que no ha llegado, al costo (sin IVA).
export const valorPendiente = (p: Pedido) => Math.round(p.lineas.reduce((t, l) => t + pendienteDe(l) * l.costo, 0) * 100) / 100;

const leerCantidad = leerNumero;

// La base no deja el mismo sabor y presentación pagados dos veces: se suman en una línea.
export function presentacionRepetida(lineas: LineaRecepcion[]): string | null {
  const vistas = new Set<string>();
  for (const l of lineas) {
    const llave = `${l.presentacionId}:${l.varianteId ?? ''}`;
    if (vistas.has(llave)) return 'Un producto está dos veces con la misma presentación y sabor: súmelo en una sola línea.';
    vistas.add(llave);
  }
  return null;
}

const DECIMALES_COSTO = 10_000;

// Cada línea pagada con sus bonificaciones (a Q0) colgadas, como en el ticket.
export function aPayloadPedido(proveedorId: string, llega: string, notas: string, lineas: LineaRecepcion[], productos: Producto[], conIva: boolean): Json {
  const porId = new Map(productos.map((p) => [p.id, p]));
  const base = (l: { productoId: string; presentacionId: string; cantidad: string; varianteId?: string }) => ({
    presentation_id: l.presentacionId,
    variant_id: varianteDe(porId.get(l.productoId), l.varianteId),
    quantity: leerCantidad(l.cantidad) ?? 0,
  });
  return {
    supplier_id: proveedorId,
    expected_date: llega,
    notes: notas.trim() || null,
    lines: lineas.map((l) => ({
      ...base(l),
      unit_cost: Math.round(((leerMonto(l.costo) ?? 0) / factorIva(conIva)) * DECIMALES_COSTO) / DECIMALES_COSTO,
      bonuses: l.bonificaciones.map(base),
    })),
  };
}

// Cuánto de lo pagado ya llegó: «3 de 5 productos» y la parte (0 a 1) para la barra.
export function progresoPedido(p: Pedido) {
  const pagadas = p.lineas.filter((l) => !l.bonificacion);
  const pedido = pagadas.reduce((t, l) => t + l.cantidad, 0);
  const llego = pagadas.reduce((t, l) => t + Math.min(l.recibido, l.cantidad), 0);
  return {
    completos: pagadas.filter((l) => pendienteDe(l) === 0).length,
    total: pagadas.length,
    parte: pedido > 0 ? llego / pedido : 0,
  };
}
