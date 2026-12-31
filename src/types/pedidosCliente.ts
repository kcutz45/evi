/**
 * pedidosCliente.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que la pantalla maneja de los pedidos de clientes y de las
 *            ventas por recaudar.
 *
 * POR QUÉ EXISTE: Tomar un pedido, entregarlo y cobrar después comparten estas formas.
 *            Las reglas viven en 58_pedidos_por_recaudar.sql.
 *
 * DEPENDE DE: types/clientes.ts, types/ventas.ts
 * USADO EN:   services/erp/pedidoClienteService.ts, hooks/usePedidosCliente.ts, components/erp/pedidosCliente/*
 * ---------------------------------------------------------------
 */
import type { FormaPago } from './clientes';
import type { LineaVentaPayload, PagoVentaPayload } from './ventas';

export type EstadoPedidoCliente = 'apartado' | 'entregado' | 'cancelado';

export interface LineaPedidoCliente {
  descripcion: string;
  variante: string | null;
  cantidad: number;
  precio: number;
  total: number;
}

export interface PedidoCliente {
  id: string;
  numero: string;
  estado: EstadoPedidoCliente;
  // AAAA-MM-DD.
  entrega: string;
  nota: string | null;
  clienteId: string;
  cliente: string;
  telefono: string | null;
  motivo: string | null;
  ventaId: string;
  total: number;
  anticipo: number;
  // Lo que falta pagar; null si ya se cerró.
  pendiente: number | null;
  lineas: LineaPedidoCliente[];
}

// Una venta entregada que todavía no se cobra.
export interface PorRecaudar {
  id: string;
  numero: string;
  fecha: string;
  cliente: string;
  nota: string | null;
  turnoId: string | null;
  entrego: string;
  total: number;
  pagado: number;
  pendiente: number;
}

export type DineroPayload = { method: FormaPago; amount: string; money_account_id?: string; reference?: string };

export type PedidoClientePayload = {
  customer_id: string;
  price_list_id?: string;
  delivery_date: string;
  note?: string;
  expected_total: number;
  lines: LineaVentaPayload[];
  deposit?: DineroPayload;
};

export type EntregaPayload = {
  order_id: string;
  cash_session_id: string;
  payments: PagoVentaPayload[];
  is_credit?: boolean;
  collect_later?: boolean;
  collect_note?: string;
  approvals?: { credito?: string };
};

// Fila de sale_orders: solo se lee el número y la fecha; lo demás llega por sale_orders_list.
export type SaleOrderRow = {
  id: string;
  company_id: string;
  number: string;
  status: EstadoPedidoCliente;
  customer_id: string;
  delivery_date: string;
};
export type PermisoExtraRow = { company_id: string; user_id: string; permission_code: string; active: boolean; denied: boolean };
export type PermisoDePuestoRow = { role_code: string; permission_code: string };
