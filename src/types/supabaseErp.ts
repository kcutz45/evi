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
 * DEPENDE DE: types/erp.ts, types/supabaseErpFunciones.ts
 * USADO EN:   lib/supabaseErp.ts
 * ---------------------------------------------------------------
 */
import type { BarcodeRow, PresentationRow, PriceRow, ProductRow, ProductVariantInsert, ProductVariantRow, UnitRow } from './catalogo';
import type { SupplierVisitorInsert, SupplierVisitorRow, SupplierVisitorUpdate } from './visitadores';
import type { ApprovalRequestRow, CompanyMemberRow, CompanyRow, UserProfileRow } from './erp';
import type { CategoryRow } from './categorias';
import type {
  PurchaseReceiptLineRow, PurchaseReceiptRow, SupplierInsert, SupplierInvoiceReceiptRow, SupplierRow, SupplierUpdate,
} from './compras';
import type { MoneyAccountRow, MoneyAccountUpdate, MoneyMovementRow, SupplierInvoiceRow } from './facturas';
import type { LocationInsert, LocationRow, LotRow, StockLevelRow, VariantCostRow } from './inventario';
import type { InventoryDocumentRow, StockMoveRow } from './kardex';
import type { PurchaseOrderLineRow, PurchaseOrderRow } from './pedidos';
import type { PermisoDePuestoRow, PermisoExtraRow, SaleOrderRow } from './pedidosCliente';
import type { PriceListRow } from './precios';
import type { CashCountRow, CashMovementRow, CashSessionRow } from '@/types/historialCaja';
import type {
  CustomerInsert, CustomerRow, PaymentAllocationTablaRow, PaymentTablaRow, SaleLineComponentRow, SaleLineRow, SaleRow,
} from '@/types/ventas';
import type { FuncionesErp } from './supabaseErpFunciones';

// Igual al `Json` que genera Supabase: lo que viaja en un parámetro jsonb.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

// Tablas que la app solo lee: escribir en ellas es por RPC.
type SoloLectura<R> = { Row: R; Insert: never; Update: never; Relationships: [] };

export type ErpDatabase = {
  public: {
    Tables: {
      // El Dueño cambia nombre y NIT (12_seguridad.sql, 66_cada_quien_su_negocio.sql).
      companies: { Row: CompanyRow; Insert: never; Update: { name?: string; nit?: string }; Relationships: [] };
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
      // Las variantes se guardan por RPC (save_variant, 45); Update queda por compatibilidad.
      product_variants: { Row: ProductVariantRow; Insert: ProductVariantInsert; Update: { name?: string }; Relationships: [] };
      // Update: solo la marca «disponible para la venta» (12_seguridad.sql, catalogo.editar).
      presentations: { Row: PresentationRow; Insert: never; Update: { sellable?: boolean }; Relationships: [] };
      barcodes: SoloLectura<BarcodeRow>;
      prices: SoloLectura<PriceRow>;
      // Se escriben por RPC (16_rpc_precios.sql): save_price_list y set_prices.
      price_lists: SoloLectura<PriceListRow>;
      // Se escriben por RPC (17_rpc_categorias.sql).
      categories: SoloLectura<CategoryRow>;
      // Inventario (fase 3): solo se escribe por confirm_inventory_document.
      // locations: si se vende desde ahí (12_seguridad.sql, config.editar).
      locations: { Row: LocationRow; Insert: LocationInsert; Update: { is_sellable?: boolean; name?: string; archived?: boolean }; Relationships: [] };
      stock_levels: SoloLectura<StockLevelRow>;
      variant_costs: SoloLectura<VariantCostRow>;
      lots: SoloLectura<LotRow>;
      // Kardex: los movimientos y los documentos que los originan.
      stock_moves: SoloLectura<StockMoveRow>;
      inventory_documents: SoloLectura<InventoryDocumentRow>;
      sales: SoloLectura<SaleRow>;
      sale_lines: SoloLectura<SaleLineRow>;
      sale_line_components: SoloLectura<SaleLineComponentRow>;
      payments: SoloLectura<PaymentTablaRow>;
      payment_allocations: SoloLectura<PaymentAllocationTablaRow>;
      // Compras (fase 3). Proveedores: INSERT/UPDATE con permiso proveedores.editar.
      suppliers: { Row: SupplierRow; Insert: SupplierInsert; Update: SupplierUpdate; Relationships: [] };
      // Visitadores (50): INSERT/UPDATE con permiso proveedores.editar.
      supplier_visitors: { Row: SupplierVisitorRow; Insert: SupplierVisitorInsert; Update: SupplierVisitorUpdate; Relationships: [] };
      // Clientes (fase 4): lectura para miembros; INSERT con permiso clientes.editar.
      customers: { Row: CustomerRow; Insert: CustomerInsert; Update: never; Relationships: [] };
      // Recepciones: solo por confirm_purchase_receipt.
      purchase_receipts: SoloLectura<PurchaseReceiptRow>;
      purchase_receipt_lines: SoloLectura<PurchaseReceiptLineRow>;
      supplier_invoice_receipts: SoloLectura<SupplierInvoiceReceiptRow>;
      // Pedidos: solo por confirm_purchase_order y close_purchase_order (30).
      purchase_orders: SoloLectura<PurchaseOrderRow>;
      purchase_order_lines: SoloLectura<PurchaseOrderLineRow>;
      // Facturas de proveedor: solo por confirm_supplier_invoice.
      supplier_invoices: SoloLectura<SupplierInvoiceRow>;
      // Cajón, bancos…: de dónde sale el dinero al pagar.
      // Movimientos con motivo: solo por register_money_movement.
      money_movements: SoloLectura<MoneyMovementRow>;
      money_accounts: { Row: MoneyAccountRow; Insert: never; Update: MoneyAccountUpdate; Relationships: [] };
      // Pedidos de clientes (58): se escriben por RPC.
      sale_orders: SoloLectura<SaleOrderRow>;
      // Lo que trae cada puesto (13), y lo permitido o quitado a cada quien (75): solo lo suyo.
      role_permissions: SoloLectura<PermisoDePuestoRow>;
      member_permission_grants: SoloLectura<PermisoExtraRow>;
      cash_sessions: SoloLectura<CashSessionRow>;
      cash_counts: SoloLectura<CashCountRow>;
      cash_movements: SoloLectura<CashMovementRow>;
    };
    Views: { [_ in never]: never };
    Functions: FuncionesErp;
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
