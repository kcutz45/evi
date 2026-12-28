/**
 * supabaseErpFunciones.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Las RPC del ERP (Args y Returns) para `ErpDatabase`.
 *
 * POR QUÉ EXISTE: supabaseErp.ts llegó al tope de 200 líneas; las
 *            funciones crecen con cada SQL nuevo y viven aparte.
 *
 * DEPENDE DE: types/supabaseErp.ts (Json), types/erp.ts, types/supabaseErpEquipo.ts,
 *             types/supabaseErpFiado.ts, types/supabaseErpPanel.ts, types/supabaseErpPorPagar.ts,
 *             types/supabaseErpTransferencias.ts
 * USADO EN:   types/supabaseErp.ts
 * ---------------------------------------------------------------
 */
import type { Rubro } from './erp';
import type { FuncionesEquipo } from './supabaseErpEquipo';
import type { FuncionesFiado } from './supabaseErpFiado';
import type { FuncionesCatalogo } from './supabaseErpCatalogo';
import type { FuncionesPanel } from './supabaseErpPanel';
import type { FuncionesPedidosCliente } from './supabaseErpPedidosCliente';
import type { FuncionesPorPagar } from './supabaseErpPorPagar';
import type { FuncionesTransferencias } from './supabaseErpTransferencias';
import type { Json } from './supabaseErp';

// Las de cada módulo viven en su archivo: supabaseErpEquipo.ts, supabaseErpFiado.ts, supabaseErpPanel.ts…
export type FuncionesErp = FuncionesCatalogo & FuncionesEquipo & FuncionesFiado & FuncionesPanel & FuncionesPedidosCliente & FuncionesPorPagar & FuncionesTransferencias & {
  // 13_arranque.sql: empresa lista para vender (solo el Dueño).
  create_company: {
    Args: { p_code: string; p_name: string; p_nit: string; p_business_line: Rubro; p_legal_name?: string };
    Returns: string;
  };
  // 14_rpc_catalogo.sql: producto completo, todo o nada.
  create_product: {
    Args: { p_company: string; p_key: string; p_payload: Json };
    Returns: string;
  };
  // 16_rpc_precios.sql: escalas de una presentación en una lista.
  set_prices: {
    Args: { p_company: string; p_key: string; p_payload: Json };
    Returns: string;
  };
  save_price_list: {
    Args: { p_company: string; p_payload: Json };
    Returns: string;
  };
  // 17_rpc_categorias.sql.
  save_category: {
    Args: { p_company: string; p_payload: Json };
    Returns: string;
  };
  set_product_category: {
    Args: { p_company: string; p_product: string; p_category: string | null };
    Returns: undefined;
  };
  // 18_rpc_codigos_etiquetas.sql. p_code null = código interno.
  add_barcode: {
    Args: { p_company: string; p_presentation: string; p_code: string | null };
    Returns: string;
  };
  remove_barcode: {
    Args: { p_company: string; p_barcode: string };
    Returns: undefined;
  };
  record_labels: {
    Args: { p_company: string; p_items: Json };
    Returns: number;
  };
  // 11_rpc_compras_inventario.sql: inicial, ajuste, merma o traslado.
  confirm_inventory_document: {
    Args: { p_company: string; p_key: string; p_payload: Json };
    Returns: string;
  };
  // Lo que llegó del proveedor: entra al inventario con su costo (R-000001).
  confirm_purchase_receipt: {
    Args: { p_company: string; p_key: string; p_payload: Json };
    Returns: string;
  };
  confirm_supplier_invoice: {
    Args: { p_company: string; p_key: string; p_payload: Json };
    Returns: string;
  };
  // 19_rpc_lotes_pendientes.sql: código y fecha de un lote PEND-….
  complete_lot: {
    Args: { p_company: string; p_lot: string; p_code: string; p_expiry: string };
    Returns: undefined;
  };
  // 21_compra_simple.sql: serie y número de un documento PEND-….
  complete_supplier_document: {
    Args: { p_company: string; p_invoice: string; p_series: string; p_number: string; p_uuid: string };
    Returns: undefined;
  };
  // 11_rpc_compras_inventario.sql: pago a proveedor (o cobro), repartido.
  register_payment: {
    Args: { p_company: string; p_key: string; p_payload: Json };
    Returns: string;
  };
  // 22_cuentas_dinero.sql: cuenta del banco o caja chica con su cuenta del libro.
  create_money_account: {
    Args: { p_company: string; p_payload: Json };
    Returns: string;
  };
  // 24_movimientos_dinero.sql: movimiento con motivo (o cuadre al empezar).
  register_money_movement: {
    Args: { p_company: string; p_key: string; p_payload: Json };
    Returns: string;
  };
  money_account_balances: {
    Args: { p_company: string };
    Returns: { money_account_id: string; balance: number }[];
  };
  // 25_reporte_contador.sql: el mes para el contador (se valida con Zod en lib/reporteContador.ts).
  // 26_corregir_iva_compra.sql: separa el IVA de una factura que se guardó sin él.
  correct_supplier_invoice_vat: {
    Args: { p_company: string; p_invoice: string; p_reason: string };
    Returns: Json;
  };
  // 27 y 28: anula la compra, sus ajustes de IVA, sus pagos y, si no se queda la mercadería, sus entregas.
  void_purchase: {
    Args: { p_company: string; p_invoice: string; p_reason: string; p_keep_goods: boolean };
    Returns: Json;
  };
  // 28_anular_entrega.sql: entrega sin compra que no llegó o se anotó por error.
  void_purchase_receipt: {
    Args: { p_company: string; p_receipt: string; p_reason: string };
    Returns: undefined;
  };
  accountant_month_report: {
    Args: { p_company: string; p_year: number; p_month: number };
    Returns: Json;
  };
  save_variant: { Args: { p_company: string; p_key: string; p_payload: Json }; Returns: string };
  set_estimated_cost: { Args: { p_company: string; p_product: string; p_cost: number }; Returns: undefined };
  // 30_pedidos.sql: pedido al proveedor (PE-000001) y cerrar lo que ya no llega.
  confirm_purchase_order: {
    Args: { p_company: string; p_key: string; p_payload: Json };
    Returns: string;
  };
  close_purchase_order: {
    Args: { p_company: string; p_order: string; p_reason: string };
    Returns: string;
  };
  // 10_rpc_ventas_caja.sql: caja y ventas del punto de venta.
  open_cash_session: {
    Args: { p_company: string; p_register: string; p_denominations: Json };
    Returns: string;
  };
  close_cash_session: {
    Args: { p_company: string; p_session: string; p_denominations: Json };
    Returns: Json;
  };
  // 35_cierre_a_ciegas.sql: el cajero no lee pagos directo.
  sale_payment_methods: {
    Args: { p_company: string; p_sales: string[] };
    Returns: { sale_id: string; methods: string[] }[];
  };
  sale_ticket_payments: {
    Args: { p_company: string; p_sale: string };
    Returns: Json;
  };
  register_cash_movement: {
    Args: { p_company: string; p_key: string; p_payload: Json };
    Returns: string;
  };
  confirm_sale: {
    Args: { p_company: string; p_key: string; p_payload: Json };
    Returns: string;
  };
  void_sale: {
    Args: { p_company: string; p_sale: string; p_reason: string; p_approval?: string };
    Returns: undefined;
  };
  // 31_punto_venta.sql: buscar para vender, estado de la caja y cuadre (el Dueño puede el suyo).
  pos_lookup: {
    Args: { p_company: string; p_register: string; p_query: string; p_price_list?: string };
    Returns: Json;
  };
  cash_session_summary: {
    Args: { p_company: string };
    Returns: Json;
  };
  review_cash_session: {
    Args: { p_company: string; p_session: string; p_approval?: string };
    Returns: undefined;
  };
  // 32_venta_por_madre.sql: buscar por producto madre y su forma habitual de escanear.
  pos_search: {
    Args: { p_company: string; p_register: string; p_query: string; p_price_list?: string };
    Returns: Json;
  };
  set_pos_scan_presentation: {
    Args: { p_company: string; p_product: string; p_presentation: string | null };
    Returns: undefined;
  };
  // 33_combos.sql: combos con regalo o a precio fijo.
  save_combo: { Args: { p_company: string; p_promotion: string | null; p_payload: Json }; Returns: string };
  set_combo_status: { Args: { p_company: string; p_promotion: string; p_status: string }; Returns: undefined };
  adjust_combo_gifts: { Args: { p_company: string; p_promotion: string; p_delta: number }; Returns: number };
  list_combos: { Args: { p_company: string }; Returns: Json };
  pos_combos: { Args: { p_company: string; p_register: string; p_price_list?: string }; Returns: Json };
};
