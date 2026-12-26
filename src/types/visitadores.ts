/**
 * visitadores.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Fila de supplier_visitors (50_visitadores.sql) y el visitador que usa la pantalla.
 *
 * POR QUÉ EXISTE: Un proveedor puede enviar a varias personas según la línea que venden.
 *
 * DEPENDE DE: —
 * USADO EN:   services/erp/visitadorService.ts, lib/visitadores.ts, components/erp/compras/proveedor/*
 * ---------------------------------------------------------------
 */
export type SupplierVisitorRow = {
  id: string;
  company_id: string;
  supplier_id: string;
  name: string;
  phone: string | null;
  product_line: string | null;
  // ISO: 1 lunes … 7 domingo.
  visit_days: number[];
  archived: boolean;
};

export type SupplierVisitorInsert = Omit<SupplierVisitorRow, 'id' | 'archived'>;
export type SupplierVisitorUpdate = Partial<Omit<SupplierVisitorRow, 'id' | 'company_id' | 'supplier_id'>>;

export interface Visitador {
  id: string;
  nombre: string;
  telefono: string | null;
  linea: string | null;
  dias: number[];
}

export interface FormaVisitador {
  nombre: string;
  telefono: string;
  linea: string;
  dias: number[];
}
