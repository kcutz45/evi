/**
 * miembros.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras de la pantalla de Miembros: leer lo que
 *            devuelve list_company_members y validar el formulario de
 *            agregar (correo y rol) y qué permisos ya trae cada rol.
 *
 * POR QUÉ EXISTE: El servicio solo habla con Supabase y la pantalla solo
 *            pinta; la forma de los datos y los mensajes viven aquí y se
 *            pueden probar sin React.
 *
 * DEPENDE DE: zod, types/miembros.ts
 * USADO EN:   services/erp/miembrosService.ts, hooks/useMiembros.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import type { EquipoEmpresa, Miembro, RolDisponible } from '@/types/miembros';

// Orden en que se ofrecen al agregar: primero los que más se dan.
const ORDEN_ROLES = ['cajero', 'vendedor', 'bodeguero', 'gerente', 'contador', 'regente', 'dueno'];
const posicion = (codigo: string) => {
  const i = ORDEN_ROLES.indexOf(codigo);
  return i === -1 ? ORDEN_ROLES.length : i;
};

const rolMiembro = z.object({ rol: z.string(), activo: z.boolean(), hasta: z.string().nullable() });

export const equipoSchema = z.object({
  miembros: z.array(z.object({
    user_id: z.string(), correo: z.string().nullable(), nombre: z.string(), soy_yo: z.boolean(),
    roles: z.array(rolMiembro).nullable(),
    // 37_personal_pin.sql; con solo el 36 corrido no vienen.
    personal: z.boolean().optional(), telefono: z.string().nullable().optional(),
    permisos_extra: z.array(z.string()).optional(),
    // 75_permisos_por_persona.sql.
    permisos_quitados: z.array(z.string()).optional(),
    // 47_gerentes.sql; antes solo entraba el Dueño, que puede con todos.
    editable: z.boolean().optional(),
  })),
  roles: z.array(z.object({
    codigo: z.string(), nombre: z.string(), descripcion: z.string().nullable(), permisos: z.array(z.string()).optional(),
  })).nullable(),
  permisos: z.array(z.object({ codigo: z.string(), descripcion: z.string() })).nullable().optional(),
}).transform((e): EquipoEmpresa => ({
  miembros: e.miembros.map((m) => ({
    userId: m.user_id, correo: m.correo ?? '', nombre: m.nombre, soyYo: m.soy_yo,
    roles: (m.roles ?? []).map((r) => ({ codigo: r.rol, activo: r.activo, hasta: r.hasta })),
    personal: m.personal ?? false, telefono: m.telefono ?? null, permisosExtra: m.permisos_extra ?? [],
    permisosQuitados: m.permisos_quitados ?? [], editable: m.editable ?? true,
  })),
  roles: (e.roles ?? []).map((r) => ({ codigo: r.codigo, nombre: r.nombre, descripcion: r.descripcion ?? '', permisos: r.permisos ?? [] }))
    .sort((a, b) => posicion(a.codigo) - posicion(b.codigo)),
  permisos: e.permisos ?? [],
}));

// Permisos que trae alguno de sus roles activos.
export function permisosDeSusRoles(miembro: Miembro, roles: RolDisponible[], ahora = Date.now()): Set<string> {
  const activos = new Set(miembro.roles.filter((r) => estaActivo([r], ahora)).map((r) => r.codigo));
  return new Set(roles.filter((r) => activos.has(r.codigo)).flatMap((r) => r.permisos));
}

// Activo: tiene al menos un rol activo y sin vencer.
export function estaActivo(roles: { activo: boolean; hasta: string | null }[], ahora = Date.now()): boolean {
  return roles.some((r) => r.activo && (r.hasta === null || Date.parse(r.hasta) > ahora));
}

const correoSchema = z.string().trim().toLowerCase().email();

export type ResultadoNuevoMiembro =
  | { ok: true; correo: string; rol: string }
  | { ok: false; error: string };

export function validarNuevoMiembro(correo: string, rol: string): ResultadoNuevoMiembro {
  const c = correoSchema.safeParse(correo);
  if (!c.success) return { ok: false, error: 'Ingrese el correo completo, por ejemplo ana@gmail.com.' };
  if (!rol) return { ok: false, error: 'Seleccione el rol en la empresa.' };
  return { ok: true, correo: c.data, rol };
}
