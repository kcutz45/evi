/**
 * comprasEnRuta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Contrato de datos y funciones puras para «En ruta» (Punto 69):
 *            compras y pedidos en tránsito con origen, destino, estado de
 *            pago, filtros y métricas de cabecera.
 *
 * POR QUÉ EXISTE: Hoy `types/pedidos.ts` solo cubre pedidos abiertos y no
 *            incluye compras directas en tránsito, destino ni estado de
 *            pago. Aquí queda definido el contrato completo para Claude.
 *
 * DEPENDE DE: date-fns
 * USADO EN:   components/erp/compras/enRuta/*,
 *             app/(erp)/muestra-compras/*
 * ---------------------------------------------------------------
 */
import { differenceInCalendarDays, parseISO } from 'date-fns';

/** FALTA: distinguir si proviene de pedido o de Nueva compra («Va en ruta»). */
export type OrigenEnRuta = 'pedido' | 'compra_directa';

/** FALTA en `Pedido`: saber si ya fue pagada, quedó a crédito o falta documento. */
export type EstadoPagoEnRuta = 'pagada' | 'credito' | 'pendiente_documento';

export type FiltroEnRuta = 'todas' | 'atrasadas' | 'hoy' | 'semana';

export const ETAPAS_RUTA = ['Registrada', 'En ruta', 'Entrega parcial', 'Recibida'] as const;

export interface ProductoEnRuta {
  /** EXISTE (purchase_order_lines.id). */
  id: string;
  /** EXISTE (products.name + variant.name). */
  nombre: string;
  /** EXISTE (presentations.name). */
  presentacion: string;
  /** EXISTE (purchase_order_lines.quantity). */
  cantidadPedida: number;
  /** EXISTE (purchase_order_lines.qty_received). */
  cantidadRecibida: number;
  /** EXISTE (purchase_order_lines.unit_cost). */
  costoUnitario: number;
  /** EXISTE (purchase_order_lines.is_bonus). */
  bonificacion: boolean;
}

export interface CompraEnRuta {
  /** EXISTE (purchase_orders.id; faltará unificar con compras directas en tránsito). */
  id: string;
  /** EXISTE (purchase_orders.number). */
  numero: string;
  /** FALTA: indicador de si nació como pedido o compra en ruta. */
  origen: OrigenEnRuta;
  /** EXISTE (suppliers.name). */
  proveedor: string;
  /** EXISTE en recepción, FALTA en `purchase_orders` / `Pedido`. */
  destinoNombre: string;
  /** EXISTE (purchase_orders.created_at). */
  fechaCompra: string;
  /** EXISTE (purchase_orders.expected_date). */
  fechaEsperada: string;
  /** EXISTE (calculado de líneas × costo). */
  total: number;
  /** FALTA en `Pedido` (solo existe en `supplier_invoices.payment_status`). */
  estadoPago: EstadoPagoEnRuta;
  /** EXISTE en `Pedido` (derivado de status: confirmada=1, recibida_parcial=2, recibida=3). */
  etapa: 0 | 1 | 2 | 3;
  /** EXISTE en `Pedido.lineas` (con nombres resueltos por variante/presentación). */
  productos: ProductoEnRuta[];
}

export interface ResumenEnRuta {
  totalCompras: number;
  montoTotal: number;
  atrasadas: number;
  lleganHoy: number;
}

function diasDiferencia(hoy: string, fechaEsperada: string): number {
  return differenceInCalendarDays(parseISO(fechaEsperada), parseISO(hoy));
}

export function etiquetaLlegadaRuta(fechaEsperada: string, hoy: string): string {
  const d = diasDiferencia(hoy, fechaEsperada);
  if (d === 0) return 'Llega hoy';
  if (d === 1) return 'Llega mañana';
  if (d > 1) return `Faltan ${d} días`;
  return `Atrasada ${-d} día${d === -1 ? '' : 's'}`;
}

export function esAtrasadaRuta(compra: CompraEnRuta, hoy: string): boolean {
  return compra.fechaEsperada < hoy;
}

export function filtrarComprasEnRuta(lista: readonly CompraEnRuta[], filtro: FiltroEnRuta, hoy: string): CompraEnRuta[] {
  const ordenadas = [...lista].sort((a, b) => a.fechaEsperada.localeCompare(b.fechaEsperada));
  if (filtro === 'todas') return ordenadas;
  if (filtro === 'atrasadas') return ordenadas.filter((c) => c.fechaEsperada < hoy);
  if (filtro === 'hoy') return ordenadas.filter((c) => c.fechaEsperada === hoy);
  return ordenadas.filter((c) => {
    const d = diasDiferencia(hoy, c.fechaEsperada);
    return d >= 0 && d <= 7;
  });
}

export function resumenEnRuta(lista: readonly CompraEnRuta[], hoy: string): ResumenEnRuta {
  return {
    totalCompras: lista.length,
    montoTotal: lista.reduce((s, c) => s + c.total, 0),
    atrasadas: lista.filter((c) => c.fechaEsperada < hoy).length,
    lleganHoy: lista.filter((c) => c.fechaEsperada === hoy).length,
  };
}
