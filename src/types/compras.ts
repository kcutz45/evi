/**
 * compras.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Filas de la base (suppliers, purchase_receipts…) y la forma
 *            en que la app habla de proveedores y recepciones.
 *
 * POR QUÉ EXISTE: Fase 3 de docs/ERP_APP.md: compras. La base guarda
 *            "supplier_id"; la pantalla dice "Distribuidora La Fe".
 *
 * DEPENDE DE: types/inventario.ts
 * USADO EN:   services/erp/compraService.ts, hooks/useProveedores.ts,
 *             hooks/useRecepcion.ts, components/erp/compras/*
 * ---------------------------------------------------------------
 */
import type { LineaInicial } from './inventario';

// general = factura con IVA · pequeno = factura de pequeño contribuyente ·
// sin_factura = recibos o nada. Solo con 'general' se separa el IVA.
export type DocumentoProveedor = 'general' | 'pequeno' | 'sin_factura';

// 29_dias_pedido.sql: el preventista pasa a tomar el pedido, al de
// 'mensaje' se le llama o escribe, y al 'mercado' se va a comprar.
export type FormaPedido = 'preventista' | 'mensaje' | 'mercado';

// ------------------------------------------------------------- filas
export type SupplierRow = {
  id: string;
  company_id: string;
  nit: string;
  name: string;
  phone: string | null;
  contact_name: string | null;
  credit_days: number;
  // 20 y 21: qué documento da (solo 'general' trae IVA que se descuenta).
  tax_regime: DocumentoProveedor;
  archived: boolean;
  // 29: días de pedido (ISO 1 lunes … 7 domingo), entrega y cada cuántas semanas.
  order_mode: FormaPedido;
  order_days: number[];
  delivery_lag: number;
  every_weeks: number;
  cycle_start: string | null;
};

export type SupplierInsert = Omit<SupplierRow, 'id' | 'archived'>;
export type SupplierUpdate = Partial<Omit<SupplierRow, 'id' | 'company_id'>>;

export type PurchaseReceiptRow = {
  id: string;
  company_id: string;
  supplier_id: string;
  location_id: string;
  number: string | null;
  status: 'borrador' | 'confirmada' | 'anulada';
  business_date: string;
  confirmed_at: string | null;
  confirmed_by: string | null;
};

export type PurchaseReceiptLineRow = {
  receipt_id: string;
  quantity: number;
  unit_cost: number;
  cost_as_paid: boolean;
  is_bonus: boolean;
};

export type SupplierInvoiceReceiptRow = { invoice_id: string; receipt_id: string };

// ----------------------------------------------------------- dominio
export interface Proveedor {
  id: string;
  nit: string;
  nombre: string;
  telefono: string | null;
  contacto: string | null;
  // A cuántos días le paga la tienda (0 = de contado).
  diasCredito: number;
  // Qué documento da: factura con IVA, de pequeño contribuyente o nada.
  documento: DocumentoProveedor;
  archivado: boolean;
  pedido: DiasPedido;
}

// Cómo y cuándo se le pide (lo usa lib/calendarioPedidos.ts).
export interface DiasPedido {
  forma: FormaPedido;
  // ISO: 1 lunes … 7 domingo. Vacío = sin día fijo.
  dias: number[];
  // Días entre el pedido y la entrega (0 = el mismo día).
  entregaEn: number;
  cadaSemanas: number;
  // Lunes de una semana en que sí toca (solo si cadaSemanas > 1).
  desde: string | null;
}

// Lo que se escribe en el formulario, todo como texto.
export interface FormaProveedorDatos {
  nit: string;
  nombre: string;
  telefono: string;
  contacto: string;
  diasCredito: string;
  documento: DocumentoProveedor;
  pedido: DiasPedido;
}

export interface Recepcion {
  id: string;
  numero: string;
  proveedorId: string;
  proveedor: string;
  ubicacion: string;
  fecha: string;
  lineas: number;
  // Como en el documento.
  valor: number;
  // Lo que guarda la base. Contra esto cuadra la factura.
  costo: number;
  // false: anterior a 65_costo_como_factura.sql, guardada sin IVA.
  talCual: boolean;
  facturada: boolean;
  // Su compra se anuló y la mercadería se quedó: cuándo (para explicar por qué volvió).
  compraAnulada: string | null;
  // Id de quien confirmó la entrega (hooks/useNombresEquipo.ts le pone nombre).
  recibioId: string | null;
}

// Lo que vino gratis colgado de una línea pagada: el mismo producto u otro
// ("por 100 fardos de Coca Jumbo, 2 bandejas de Coca desechable"). Costo Q0.
// Si vino del pedido (30_pedidos.sql): su línea y cuántas se pidieron.
export interface EnlacePedido {
  lineaId: string;
  presentacionId: string;
  varianteId?: string;
  pedidas: number;
}

export interface Bonificacion {
  clave: string;
  productoId: string;
  presentacionId: string;
  // Sabor elegido (solo si el producto tiene varios).
  varianteId?: string;
  cantidad: string;
  lote: string;
  vence: string;
  pedido?: EnlacePedido;
}

// Una línea pagada de la recepción, con sus bonificaciones abajo.
export interface LineaRecepcion extends LineaInicial {
  bonificaciones: Bonificacion[];
  // El costo lo puso la app (el de la última vez): al cambiar de
  // presentación se recalcula; si la persona lo escribió, no se toca.
  costoAuto: boolean;
  pedido?: EnlacePedido;
}

// Un lote que entró sin código ni fecha y falta completar.
export interface LotePendiente {
  id: string;
  producto: string;
  ubicacion: string;
  cantidad: number;
  base: string;
}

// 'pago' solo en Nueva compra: el comprobante y cómo se pagó (hooks/useCompraDirecta.ts).
// 'armar' y 'confirmar': los pasos cortos de la ronda 19 (lib/pasosCompra.ts).
export type PasoRecepcion = 'proveedor' | 'donde' | 'productos' | 'pago' | 'revisar' | 'armar' | 'confirmar';
