/**
 * facturas.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Filas de la base (supplier_invoices, money_accounts) y la
 *            forma en que la app habla de la compra registrada (factura,
 *            recibo o sin documento) y de su pago.
 *
 * POR QUÉ EXISTE: Fase 3 de docs/ERP_APP.md: la compra va aparte de la
 *            recepción. Se separó de types/compras.ts para que ninguno
 *            pase de 200 líneas.
 *
 * DEPENDE DE: nada
 * USADO EN:   services/erp/facturaService.ts, services/erp/pagoService.ts,
 *             hooks/useCompra.ts, hooks/useFacturas.ts, lib/facturas.ts,
 *             components/erp/compras/*
 * ---------------------------------------------------------------
 */

// ------------------------------------------------------------- filas
export type TipoDocumento = 'factura' | 'recibo' | 'sin_documento';

export type SupplierInvoiceRow = {
  id: string;
  company_id: string;
  supplier_id: string;
  doc_kind: TipoDocumento;
  fel_series: string;
  fel_number: string;
  invoice_date: string;
  due_date: string;
  status: 'borrador' | 'por_autorizar' | 'confirmada' | 'anulada';
  total: number;
  amount_paid: number;
  payment_status: 'pendiente' | 'parcial' | 'pagada';
  // 27 y 28: cuándo, por qué y quién la anuló.
  voided_at: string | null;
  void_reason: string | null;
  voided_by: string | null;
};

export type MoneyAccountRow = {
  id: string;
  company_id: string;
  name: string;
  kind: 'efectivo' | 'banco' | 'tarjeta' | 'billetera';
  bank_name: string | null;
  account_number_last4: string | null;
  archived: boolean;
};

// Solo se cambia nombre, banco, últimos 4 y archivado; crearla va por create_money_account.
export type MoneyAccountUpdate = Partial<Pick<MoneyAccountRow, 'name' | 'bank_name' | 'account_number_last4' | 'archived'>>;

// ----------------------------------------------------------- dominio
// Una compra registrada: lo que se le debe (o ya se le pagó) al proveedor.
export interface Factura {
  id: string;
  tipo: TipoDocumento;
  // "A1B2-123", "Recibo 101, 102" o "Sin documento".
  numero: string;
  // El número se dejó para después (PEND-…).
  sinNumero: boolean;
  proveedorId: string;
  proveedor: string;
  fecha: string;
  vence: string;
  total: number;
  pagado: number;
  estadoPago: SupplierInvoiceRow['payment_status'];
  // Compra en ruta (60): 'todo' = no ha llegado nada; 'parte' = falta algo; null = ya está adentro.
  porRecibir: 'todo' | 'parte' | null;
}

// Compra anulada (27_anular_compra.sql): se ve aparte, en gris y sin acciones.
export interface FacturaAnulada {
  id: string;
  tipo: TipoDocumento;
  numero: string;
  proveedor: string;
  fecha: string;
  total: number;
  anuladaEl: string;
  motivo: string;
  // Nombre de quien la anuló, si se puede ver (cada quien ve el suyo; el Dueño, todos).
  anuladaPor: string | null;
}

// Lo que se escribe al registrar la compra, todo como texto. El total va
// como lo trae el papel (con IVA incluido).
export interface DatosCompra {
  tipo: TipoDocumento;
  serie: string;
  numero: string;
  fecha: string;
  total: string;
  descuento: string;
  // De contado se paga en el momento; al crédito queda la deuda.
  credito: boolean;
  vence: string;
  // El vencimiento lo puso la app (fecha + días de crédito).
  venceAuto: boolean;
}

export type MetodoPago = 'efectivo' | 'transferencia' | 'deposito' | 'cheque';

export interface DatosPago {
  cuentaId: string;
  metodo: MetodoPago;
  // Número de boleta, transferencia o cheque (opcional).
  referencia: string;
}

export interface CuentaDinero {
  id: string;
  nombre: string;
  tipo: MoneyAccountRow['kind'];
  // Lo que hay registrado; sin él, el rol no puede ver saldos.
  saldo?: number;
}

// Para la pantalla de Cuentas de dinero: con banco, últimos 4 y saldo del libro.
export interface CuentaConSaldo extends CuentaDinero {
  banco: string | null;
  ultimos4: string | null;
  archivada: boolean;
  saldo: number;
}

export type TipoCuentaNueva = 'banco' | 'efectivo';

export type MotivoMovimiento = 'cuadre_inicial' | 'cargo_banco' | 'gasto_operativo' | 'aporte_dueno'
  | 'retiro_dueno' | 'intereses' | 'faltante' | 'sobrante' | 'traslado' | 'devolucion_proveedor';

export type MoneyMovementRow = {
  id: string;
  company_id: string;
  money_account_id: string;
  to_account_id: string | null;
  reason: MotivoMovimiento;
  direction: 'entra' | 'sale';
  amount: number;
  note: string | null;
  movement_date: string;
  created_at: string;
};

export interface Movimiento {
  id: string;
  cuenta: string;
  destino: string | null;
  motivo: MotivoMovimiento;
  entra: boolean;
  monto: number;
  nota: string | null;
  fecha: string;
}

// Lo que se escribe en la hoja de movimiento (texto, como en los inputs).
export interface DatosMovimiento {
  motivo: MotivoMovimiento | null;
  monto: string;
  destinoId: string;
  // Solo en gasto operativo: uno de GASTOS.
  gasto: string;
  nota: string;
}

// Lo que se escribe en la hoja (texto, como en los inputs).
export interface DatosCuenta {
  tipo: TipoCuentaNueva;
  nombre: string;
  banco: string;
  ultimos4: string;
  saldoInicial: string;
}
