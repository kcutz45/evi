/**
 * ventas.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que la pantalla le manda a la base en el punto de
 *            venta: la venta para confirm_sale, el conteo de billetes y
 *            los movimientos de efectivo del turno.
 *
 * POR QUÉ EXISTE: Las RPC de 10_rpc_ventas_caja.sql reciben jsonb; aquí
 *            queda escrita su forma para que el servicio no arme objetos
 *            a ciegas. Lo que la base devuelve está en lib/ventaSchemas.ts.
 *
 * DEPENDE DE: lib/constants.ts (DENOMINACIONES_Q)
 * USADO EN:   services/erp/ventaService.ts, services/erp/cajaService.ts
 * ---------------------------------------------------------------
 */
import type { DENOMINACIONES_Q } from '@/lib/constants';

// Mismos valores que el check de payments.method (06_compras.sql).
export type FormaPago = 'efectivo' | 'tarjeta' | 'transferencia' | 'deposito' | 'cheque';

// Cómo entró el producto a la venta (sale_lines.entry_mode).
export type ModoEntrada = 'lector' | 'manual' | 'busqueda';

// {"200": 2, "0.25": 8}: cuántos billetes o monedas hay de cada uno.
export type Denominacion = (typeof DENOMINACIONES_Q)[number];
export type Conteo = Partial<Record<Denominacion, number>>;

// De qué sabor y bodega sale cada parte de la línea (32_venta_por_madre.sql).
export type ComponenteVentaPayload = {
  variant_id: string;
  location_id: string;
  base_qty: number;
};

// variant_id va solo en presentaciones cerradas; una surtida lleva sus sabores en components.
export type LineaVentaPayload = {
  presentation_id: string;
  variant_id?: string;
  quantity: number;
  unit_price: number;
  scanned_code?: string;
  entry_mode: ModoEntrada;
  components?: ComponenteVentaPayload[];
  promotion_id?: string;                 // combo (33_combos.sql)
  combo_role?: 'paga' | 'regalo';
  // Unidad suelta junto a un fardo (57): a su precio proporcional o aparte.
  unit_mode?: 'pedido' | 'aparte';
};

// Sin money_account_id, el pago cae al cajón de la caja (solo efectivo).
export type PagoVentaPayload = {
  method: FormaPago;
  amount: number;
  money_account_id?: string;
  reference?: string;
};

// expected_total: si el servidor calcula otro total, rechaza la venta.
export type VentaPayload = {
  cash_session_id: string;
  customer_id?: string;
  price_list_id?: string;
  expected_total: number;
  lines: LineaVentaPayload[];
  payments: PagoVentaPayload[];
  // Fiado (38): lo que no se paga queda debiendo el cliente.
  is_credit?: boolean;
  // Por recaudar (58): se entrega ahora y se cobra después.
  collect_later?: boolean;
  collect_note?: string;
  // Autorización del Dueño cuando el fiado pasa el límite del cliente.
  approvals?: { credito?: string };
};

// La venta ya guardada, para su comprobante.
export interface VentaHecha {
  id: string;
  numero: string | null;
  total: number;
  pagos: PagoVentaPayload[];
  // Lo que ya había dado, si viene de un pedido.
  anticipo?: number;
}

// Al fiado: la venta quedó, o espera el sí del Dueño (con el id de la solicitud).
export type ResultadoFiado = { tipo: 'hecha'; venta: VentaHecha } | { tipo: 'espera'; autorizacionId: string };

export type TipoMovimientoCaja = 'entrada' | 'salida' | 'retiro_boveda';

export type MovimientoCajaPayload = {
  session_id: string;
  kind: TipoMovimientoCaja;
  amount: number;
  reason: string;
};

// Cliente elegido en /vender (null = Consumidor final).
export interface ClienteVenta {
  id: string;
  nit: string;
  nombre: string;
  telefono: string | null;
  listaPrecioId: string | null;
  // «Mayorista»; null = Público.
  listaPrecio: string | null;
}

export type CustomerRow = {
  id: string;
  company_id: string;
  nit: string;
  name: string;
  phone: string | null;
  price_list_id: string | null;
  archived: boolean;
};

export type CustomerInsert = {
  company_id: string;
  nit: string;
  name: string;
  phone?: string | null;
};

export type SaleRow = {
  id: string;
  company_id: string;
  customer_id: string;
  number: string | null;
  status: 'borrador' | 'por_autorizar' | 'confirmada' | 'anulada';
  customer_nit: string;
  customer_name: string;
  cash_session_id: string | null;
  business_date: string;
  subtotal: number;
  discount: number;
  total: number;
  amount_paid: number;
  payment_status: 'pendiente' | 'parcial' | 'pagada';
  // Venta al crédito y su plazo (07_ventas.sql).
  is_credit: boolean;
  due_date: string | null;
  confirmed_at: string | null;
  confirmed_by: string | null;
  created_at: string;
  voided_at: string | null;
  void_reason: string | null;
};

export type SaleLineRow = {
  id: string;
  sale_id: string;
  line_no: number;
  description: string;
  quantity: number;
  factor: number;
  unit_price: number;
  discount: number;
  line_total: number;
  variant_id: string | null;
  presentation_id: string;
};

export type SaleLineComponentRow = {
  id: string;
  sale_line_id: string;
  variant_id: string;
  base_qty: number;
};

export type PaymentRow = {
  id: string;
  company_id: string;
  method: FormaPago;
  reference: string | null;
  amount: number;
  status: 'confirmado' | 'anulado';
};

export type PaymentAllocationRow = {
  id: string;
  payment_id: string;
  sale_id: string | null;
  amount: number;
};

// Lo que tienen de más los pagos a proveedores (06_compras.sql).
export type PaymentTablaRow = PaymentRow & {
  direction: 'entrante' | 'saliente';
  supplier_id: string | null;
  money_account_id: string;
  payment_date: string;
  void_reason: string | null;
  created_at: string;
};

export type PaymentAllocationTablaRow = PaymentAllocationRow & { supplier_invoice_id: string | null };
