/**
 * miembros.ts (types)
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos del equipo de una empresa: quién entra y con qué rol.
 * POR QUÉ EXISTE: Los comparten el servicio, el hook y la pantalla de
 *            Miembros (36_miembros.sql).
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
}

export interface RolDisponible {
  codigo: string;
  nombre: string;
  descripcion: string;
}

export interface EquipoEmpresa {
  miembros: Miembro[];
  roles: RolDisponible[];
}
