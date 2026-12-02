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
import type { ApprovalRequestRow, CompanyMemberRow, CompanyRow, Rubro, UserProfileRow } from './erp';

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
    };
    Views: { [_ in never]: never };
    Functions: {
      // 13_arranque.sql: empresa lista para vender (solo el Dueño).
      create_company: {
        Args: { p_code: string; p_name: string; p_nit: string; p_business_line: Rubro; p_legal_name?: string };
        Returns: string;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
