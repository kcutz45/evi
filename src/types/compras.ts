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
};

export type PurchaseReceiptLineRow = {
  receipt_id: string;
  quantity: number;
  unit_cost: number;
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
}

// Lo que se escribe en el formulario, todo como texto.
export interface FormaProveedorDatos {
  nit: string;
  nombre: string;
  telefono: string;
  contacto: string;
  diasCredito: string;
  documento: DocumentoProveedor;
}

export interface Recepcion {
  id: string;
  numero: string;
  proveedorId: string;
  proveedor: string;
  ubicacion: string;
  fecha: string;
  lineas: number;
  // Como en el papel (con IVA si el proveedor es régimen general).
  valor: number;
  // Lo que guarda la base: costo sin IVA. Contra esto cuadra la factura.
  costo: number;
  facturada: boolean;
}

// Lo que vino gratis colgado de una línea pagada: el mismo producto u otro
// ("por 100 fardos de Coca Jumbo, 2 bandejas de Coca desechable"). Costo Q0.
export interface Bonificacion {
  clave: string;
  productoId: string;
  presentacionId: string;
  cantidad: string;
  lote: string;
  vence: string;
}

// Una línea pagada de la recepción, con sus bonificaciones abajo.
export interface LineaRecepcion extends LineaInicial {
  bonificaciones: Bonificacion[];
  // El costo lo puso la app (el de la última vez): al cambiar de
  // presentación se recalcula; si la persona lo escribió, no se toca.
  costoAuto: boolean;
}

// Un lote que entró sin código ni fecha y falta completar.
export interface LotePendiente {
  id: string;
  producto: string;
  ubicacion: string;
  cantidad: number;
  base: string;
}

export type PasoRecepcion = 'proveedor' | 'donde' | 'productos' | 'revisar';
