/**
 * porPagar.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos de cuentas por pagar a proveedores: a quién se le debe,
 *            el estado de cuenta de un proveedor y el pedido de pago.
 *
 * POR QUÉ EXISTE: Contrato entre services/erp/porPagarService.ts (RPC de
 *            39_cuentas_por_pagar.sql), los hooks y las pantallas de
 *            /compras/por-pagar. Los montos van en quetzales con 2 decimales.
 *
 * DEPENDE DE: nada
 * USADO EN:   lib/porPagarEsquemas.ts, services/erp/porPagarService.ts,
 *             hooks/usePorPagar.ts, hooks/useCuentaProveedor.ts,
 *             components/erp/compras/porPagar/*
 * ---------------------------------------------------------------
 */

/** Una fila de «a quién le debo» (supplier_payables). */
export interface DeudaProveedor {
  id: string;
  nombre: string;
  nit: string;
  telefono: string | null;
  archivado: boolean;
  diasCredito: number;
  debe: number;
  vencido: number;
  venceEnSieteDias: number;
  /** Antigüedad: lo que todavía no vence y lo vencido por tramos de días. */
  alDia: number;
  vencido1a30: number;
  vencido31a60: number;
  vencidoMasDe60: number;
  documentos: number;
  /** Fecha (YYYY-MM-DD) de la factura que vence primero. */
  vencePrimero: string | null;
}

/** Una factura o documento con saldo (de la que vence antes a la que vence después). */
export interface DocumentoPorPagar {
  id: string;
  serie: string | null;
  numero: string | null;
  tipo: string;
  fecha: string;
  vence: string | null;
  total: number;
  pagado: number;
  pendiente: number;
}

export interface PagoProveedorHecho {
  id: string;
  fecha: string;
  creado: string;
  monto: number;
  forma: string;
  referencia: string | null;
  cuenta: string;
  /** 'confirmado' o 'anulado'. */
  estado: string;
  motivoAnulacion: string | null;
  /** false si salió de un turno de caja que ya se cerró: ya no se puede anular. */
  turnoAbierto: boolean;
  documentos: { serie: string | null; numero: string | null; monto: number }[];
}

export interface EstadoCuentaProveedor {
  proveedor: { id: string; nombre: string; nit: string; telefono: string | null; archivado: boolean; diasCredito: number };
  pendientes: DocumentoPorPagar[];
  /** Los últimos 100 pagos, del más nuevo al más viejo. */
  pagos: PagoProveedorHecho[];
}

export type MetodoPagoProveedor = 'efectivo' | 'transferencia' | 'deposito' | 'cheque';

/** Lo que se manda a pay_supplier (ya validado). */
export interface NuevoPagoProveedor {
  proveedorId: string;
  monto: number;
  metodo: MetodoPagoProveedor;
  cuentaId: string;
  referencia: string | null;
  /** Vacío = la base reparte de la que vence antes a la que vence después. */
  reparto: { documentoId: string; monto: number }[];
}

/** Una compra a crédito con saldo, de cualquier proveedor. */
export interface CreditoActivo {
  id: string;
  proveedorId: string;
  numero: string;
  fecha: string;
  vence: string;
  total: number;
  pagado: number;
  pendiente: number;
}

/** Un pago a proveedor, para «Pagos realizados». */
export interface PagoDelMes {
  id: string;
  proveedorId: string;
  proveedor: string;
  fecha: string;
  monto: number;
  forma: string;
  referencia: string | null;
  cuenta: string;
  anulado: boolean;
  motivo: string | null;
  documentos: string[];
}
