/**
 * miembros.ts (types)
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos del equipo de una empresa: quién entra, con qué rol,
 *            si es personal con PIN y sus permisos extra.
 * POR QUÉ EXISTE: Los comparten el servicio, el hook y la pantalla de
 *            Miembros (36_miembros.sql, 37_personal_pin.sql).
 * USADO EN:   lib/miembros.ts, services/erp/miembrosService.ts,
 *             hooks/useMiembros.ts, components/erp/miembros/*
 * ---------------------------------------------------------------
 */
export interface RolDeMiembro {
  codigo: string;
  activo: boolean;
  hasta: string | null;
}

export interface Miembro {
  userId: string;
  correo: string;
  nombre: string;
  soyYo: boolean;
  roles: RolDeMiembro[];
  // Personal con PIN: entra con su teléfono (502…) y no tiene correo.
  personal: boolean;
  telefono: string | null;
  // Lo que se le permitió o quitó aparte de su puesto (75).
  permisosExtra: string[];
  permisosQuitados: string[];
  // 47: quien mira puede cambiarle roles, permisos y PIN.
  editable: boolean;
}

export interface RolDisponible {
  codigo: string;
  nombre: string;
  descripcion: string;
  // Lo que el rol ya trae.
  permisos: string[];
}

export interface PermisoDisponible {
  codigo: string;
  descripcion: string;
}

export interface EquipoEmpresa {
  miembros: Miembro[];
  roles: RolDisponible[];
  permisos: PermisoDisponible[];
}
