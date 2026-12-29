/**
 * pedidos.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos de los pedidos a proveedores: las filas de
 *            purchase_orders y purchase_order_lines, y cómo los ve la app.
 *
 * POR QUÉ EXISTE: docs/ERP_PEDIDOS.md, paso D. types/compras.ts ya está
 *            cerca del tope de líneas; los pedidos van aparte.
 *
 * DEPENDE DE: types/pedidoArmado.ts
 * USADO EN:   types/supabaseErp.ts, services/erp/pedidoService.ts,
 *             lib/pedidos.ts, hooks/usePedidos.ts, hooks/useRecepcion.ts,
 *             components/erp/compras/pedidos/*
 * ---------------------------------------------------------------
 */

import type { AcuerdoPedido } from './pedidoArmado';

export type EstadoPedido = 'borrador' | 'confirmada' | 'recibida_parcial' | 'recibida' | 'cerrada' | 'anulada';

// ------------------------------------------------------------- filas
export type PurchaseOrderRow = {
  id: string;
  company_id: string;
  supplier_id: string;
  number: string | null;
  status: EstadoPedido;
  expected_date: string | null;
  notes: string | null;
  created_at: string;
  closed_at: string | null;
  close_reason: string | null;
};

export type PurchaseOrderLineRow = {
  id: string;
  order_id: string;
  presentation_id: string;
  variant_id: string;
  quantity: number;
  unit_cost: number;
  qty_received: number;
  cost_as_paid: boolean;
  is_bonus: boolean;
  bonus_of: string | null;
};

// ----------------------------------------------------------- dominio
export interface LineaPedido {
  id: string;
  presentacionId: string;
  variantId: string;
  // En presentaciones (fardos, cajas…).
  cantidad: number;
  recibido: number;
  // Lo que no llegó y ya se resolvió con el proveedor (61_faltantes_proveedor.sql).
  resuelto: number;
  // Por presentación, como lo da el proveedor: lo que se espera pagar (0 si es bonificación).
  costo: number;
  bonificacion: boolean;
  // La línea pagada de la que cuelga la bonificación.
  de: string | null;
}

// 60_compra_en_ruta.sql. null en Pedido: la base todavía no lo tiene.
export interface SeguimientoPedido {
  compro: string | null;
  revisaron: string | null;
  // «Realizar una compra»: ya tiene su compra registrada antes de llegar.
  // devuelto: el dinero que el proveedor ya regresó de esta compra.
  factura: { id: string; total: number; pagado: number; devuelto: number } | null;
  // La base ya resuelve faltantes (61). false: solo se pueden registrar como pérdida.
  resuelveFaltantes: boolean;
}

export interface Pedido {
  id: string;
  numero: string;
  proveedorId: string;
  proveedor: string;
  estado: EstadoPedido;
  // Fecha en que se espera ('AAAA-MM-DD').
  llega: string;
  creado: string;
  notas: string | null;
  motivoCierre: string | null;
  seguimiento: SeguimientoPedido | null;
  // Con quién y cuándo se paga (63_pedido_visitador.sql); null: no se acordó nada.
  acuerdo: AcuerdoPedido | null;
  lineas: LineaPedido[];
}
