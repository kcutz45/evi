/**
 * miembros.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras de la pantalla de Miembros: leer lo que
 *            devuelve list_company_members y validar el formulario de
 *            agregar (correo y rol).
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
import type { EquipoEmpresa } from '@/types/miembros';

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
  })),
  roles: z.array(z.object({ codigo: z.string(), nombre: z.string(), descripcion: z.string().nullable() })).nullable(),
}).transform((e): EquipoEmpresa => ({
  miembros: e.miembros.map((m) => ({
    userId: m.user_id, correo: m.correo ?? '', nombre: m.nombre, soyYo: m.soy_yo,
    roles: (m.roles ?? []).map((r) => ({ codigo: r.rol, activo: r.activo, hasta: r.hasta })),
  })),
  roles: (e.roles ?? []).map((r) => ({ codigo: r.codigo, nombre: r.nombre, descripcion: r.descripcion ?? '' }))
    .sort((a, b) => posicion(a.codigo) - posicion(b.codigo)),
}));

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
  if (!c.success) return { ok: false, error: 'Escribí el correo completo, por ejemplo ana@gmail.com.' };
  if (!rol) return { ok: false, error: 'Elegí qué va a hacer en la empresa.' };
  return { ok: true, correo: c.data, rol };
}
