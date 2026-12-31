/**
 * erp.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos del ERP: filas de las tablas base (empresas,
 *            membresías, perfiles) y los tipos de dominio que usa la
 *            interfaz (Empresa, Rubro).
 *
 * POR QUÉ EXISTE: La base nueva (supabase/erp) es otra; sus filas en
 *            snake_case se quedan aquí y los componentes solo ven los
 *            tipos de dominio en español.
 *
 * DEPENDE DE: supabase/erp/01_base.sql
 * USADO EN:   types/supabaseErp.ts, services/erp/*, hooks/useEmpresas.ts
 * ---------------------------------------------------------------
 */

export const RUBROS = ['abarroteria', 'granos', 'calzado', 'farmacia', 'otro'] as const;
export type Rubro = (typeof RUBROS)[number];

export const NOMBRE_RUBRO: Record<Rubro, string> = {
  abarroteria: 'Abarrotería',
  granos: 'Granos básicos',
  calzado: 'Calzado',
  farmacia: 'Farmacia',
  otro: 'Otro',
};

// ---------------------------------------------------------------- filas
export type CompanyRow = {
  id: string;
  code: string;
  name: string;
  legal_name: string | null;
  nit: string;
  business_line: Rubro;
  vat_regime: 'general' | 'pequeno_contribuyente' | null;
  cost_method: 'promedio' | 'peps';
  active: boolean;
  created_at: string;
};

export type CompanyMemberRow = {
  id: string;
  company_id: string;
  user_id: string;
  role_code: string;
  active: boolean;
  valid_until: string | null;
};

export type UserProfileRow = {
  id: string;
  full_name: string;
  is_owner: boolean;
};

export type ApprovalRequestRow = {
  id: string;
  company_id: string;
  kind: string;
  status: 'pendiente' | 'aprobada' | 'rechazada' | 'vencida';
  amount: number | null;
  percent: number | null;
  reason: string | null;
  requested_at: string;
};

// ---------------------------------------------------------------- dominio
export interface Empresa {
  id: string;
  codigo: string;
  nombre: string;
  nit: string;
  rubro: Rubro;
  // Roles del usuario en esta empresa. El Dueño ve todas, aun sin rol.
  roles: string[];
}

// Lo que el Dueño corrige después (Configuración).
export type DatosNegocio = Pick<NuevaEmpresa, 'nombre' | 'nit'>;

export interface NuevaEmpresa {
  codigo: string;
  nombre: string;
  nit: string;
  rubro: Rubro;
}
