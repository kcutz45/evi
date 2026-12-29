/**
 * comprasEnRuta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Contrato de datos y funciones puras para «En ruta» (Punto 69):
 *            compras y pedidos en tránsito con origen, destino, estado de
 *            pago, filtros y métricas de cabecera.
 *
 * POR QUÉ EXISTE: La pantalla pinta este contrato; lib/enRutaDesdePedidos.ts
 *            lo llena con los pedidos abiertos. El destino todavía no se
 *            guarda en el pedido: llega null y la tarjeta no lo muestra.
 *
 * DEPENDE DE: date-fns
 * USADO EN:   components/erp/compras/enRuta/*, lib/enRutaDesdePedidos.ts
 * ---------------------------------------------------------------
 */
import { differenceInCalendarDays, parseISO } from 'date-fns';

/** 'compra_directa' = «Realizar una compra»: ya comprada, viene en camino. */
export type OrigenEnRuta = 'pedido' | 'compra_directa';

export type EstadoPagoEnRuta = 'pagada' | 'parcial' | 'credito' | 'al_recibir';

export const TEXTO_PAGO_RUTA: Record<EstadoPagoEnRuta, string> = {
  pagada: 'Pagada', parcial: 'Pagada en parte', credito: 'A crédito', al_recibir: 'Se paga al recibir',
};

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
  /** Lo que no llegó y ya se resolvió con el proveedor (61_faltantes_proveedor.sql). */
  cantidadResuelta: number;
  /** EXISTE (purchase_order_lines.unit_cost). */
  costoUnitario: number;
  /** EXISTE (purchase_order_lines.is_bonus). */
  bonificacion: boolean;
}

export interface CompraEnRuta {
  /** EXISTE (purchase_orders.id; la compra en ruta también es un pedido). */
  id: string;
  /** EXISTE (purchase_orders.number). */
  numero: string;
  /** Pedido o compra en ruta (purchase_orders.paid_invoice_id). */
  origen: OrigenEnRuta;
  /** EXISTE (suppliers.name). */
  proveedor: string;
  /** FALTA en `purchase_orders` / `Pedido`: hoy siempre null. */
  destinoNombre: string | null;
  /** EXISTE (purchase_orders.created_at). */
  fechaCompra: string;
  /** EXISTE (purchase_orders.expected_date). */
  fechaEsperada: string;
  /** EXISTE (calculado de líneas × costo). */
  total: number;
  /** De la compra (supplier_invoices); un pedido se paga al recibirlo. */
  estadoPago: EstadoPagoEnRuta;
  /** La base ya deja resolver lo que falta (61). */
  resuelveFaltantes: boolean;
  /** purchase_order_tracking (60); null si la base no lo tiene o el rol no lo ve. */
  compro: string | null;
  revisaron: string | null;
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
