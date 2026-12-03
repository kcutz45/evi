/**
 * supabaseErp.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipo `ErpDatabase` para el cliente de Supabase del ERP.
 *
 * POR QUÉ EXISTE: Misma forma que genera `supabase gen types`. Se
 *            escribe a mano por módulo mientras el proyecto de Supabase
 *            del ERP no exista; cuando exista, se reemplaza por el
 *            generado sin tocar el resto del código.
 *
 * PENDIENTE: catálogo, inventario, ventas… se agregan en su fase
 *            (docs/ERP_APP.md).
 *
 * DEPENDE DE: types/erp.ts
 * USADO EN:   lib/supabaseErp.ts
 * ---------------------------------------------------------------
 */
import type { BarcodeRow, PresentationRow, PriceRow, ProductRow, ProductVariantRow, UnitRow } from './catalogo';
import type { ApprovalRequestRow, CompanyMemberRow, CompanyRow, Rubro, UserProfileRow } from './erp';
import type { CategoryRow } from './categorias';
import type {
  PurchaseReceiptLineRow, PurchaseReceiptRow, SupplierInsert, SupplierInvoiceReceiptRow, SupplierRow, SupplierUpdate,
} from './compras';
import type { MoneyAccountRow, MoneyAccountUpdate, MoneyMovementRow, SupplierInvoiceRow } from './facturas';
import type { LocationRow, LotRow, StockLevelRow, VariantCostRow } from './inventario';
import type { DocumentoNumeroRow, InventoryDocumentRow, StockMoveRow } from './kardex';
import type { PriceListRow } from './precios';

// Igual al `Json` que genera Supabase: lo que viaja en un parámetro jsonb.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

// Tablas que la app solo lee: escribir en ellas es por RPC.
type SoloLectura<R> = { Row: R; Insert: never; Update: never; Relationships: [] };

export type ErpDatabase = {
  public: {
    Tables: {
      companies: SoloLectura<CompanyRow>;
      company_members: SoloLectura<CompanyMemberRow>;
      user_profiles: {
        Row: UserProfileRow;
        Insert: never;
        Update: { full_name?: string };
        Relationships: [];
      };
      approval_requests: SoloLectura<ApprovalRequestRow>;
      // Catálogo (fase 2): se crea por RPC create_product; archivar es UPDATE.
      units: SoloLectura<UnitRow>;
      products: {
        Row: ProductRow;
        Insert: never;
        Update: { archived?: boolean; name?: string; brand?: string | null };
        Relationships: [];
      };
      product_variants: SoloLectura<ProductVariantRow>;
      presentations: SoloLectura<PresentationRow>;
      barcodes: SoloLectura<BarcodeRow>;
      prices: SoloLectura<PriceRow>;
      // Se escriben por RPC (16_rpc_precios.sql): save_price_list y set_prices.
      price_lists: SoloLectura<PriceListRow>;
      // Se escriben por RPC (17_rpc_categorias.sql).
      categories: SoloLectura<CategoryRow>;
      // Inventario (fase 3): solo se escribe por confirm_inventory_document.
      locations: SoloLectura<LocationRow>;
      stock_levels: SoloLectura<StockLevelRow>;
      variant_costs: SoloLectura<VariantCostRow>;
      lots: SoloLectura<LotRow>;
      // Kardex: los movimientos y los documentos que los originan.
      stock_moves: SoloLectura<StockMoveRow>;
      inventory_documents: SoloLectura<InventoryDocumentRow>;
      sales: SoloLectura<DocumentoNumeroRow>;
      // Compras (fase 3). Proveedores: INSERT/UPDATE con permiso proveedores.editar.
      suppliers: { Row: SupplierRow; Insert: SupplierInsert; Update: SupplierUpdate; Relationships: [] };
      // Recepciones: solo por confirm_purchase_receipt.
      purchase_receipts: SoloLectura<PurchaseReceiptRow>;
      purchase_receipt_lines: SoloLectura<PurchaseReceiptLineRow>;
      supplier_invoice_receipts: SoloLectura<SupplierInvoiceReceiptRow>;
      // Facturas de proveedor: solo por confirm_supplier_invoice.
      supplier_invoices: SoloLectura<SupplierInvoiceRow>;
      // Cajón, bancos…: de dónde sale el dinero al pagar.
      // Movimientos con motivo: solo por register_money_movement.
      money_movements: SoloLectura<MoneyMovementRow>;
      money_accounts: { Row: MoneyAccountRow; Insert: never; Update: MoneyAccountUpdate; Relationships: [] };
    };
    Views: { [_ in never]: never };
    Functions: {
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
      accountant_month_report: {
        Args: { p_company: string; p_year: number; p_month: number };
        Returns: Json;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
