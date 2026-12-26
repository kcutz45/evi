/**
 * gerentes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras de la pantalla Gerentes: leer lo que devuelve
 *            owner_managers y decir cuándo entró cada quien.
 *
 * POR QUÉ EXISTE: El servicio solo habla con Supabase y la pantalla solo
 *            pinta; la forma de los datos se valida aquí.
 *
 * DEPENDE DE: zod
 * USADO EN:   services/erp/gerentesService.ts, components/erp/gerentes/*
 * ---------------------------------------------------------------
 */
import { z } from 'zod';

export const empresasConGerentesSchema = z.array(z.object({
  id: z.string(), nombre: z.string(), rubro: z.string(), equipo: z.number(),
  gerentes: z.array(z.object({
    user_id: z.string(), nombre: z.string(), personal: z.boolean(), telefono: z.string().nullable(),
    correo: z.string().nullable(), activo: z.boolean(), ultima_entrada: z.string().nullable(),
  }).transform((g) => ({
    userId: g.user_id, nombre: g.nombre, personal: g.personal, telefono: g.telefono,
    correo: g.correo, activo: g.activo, ultimaEntrada: g.ultima_entrada,
  }))),
}));

export type EmpresaConGerentes = z.output<typeof empresasConGerentesSchema>[number];
export type Gerente = EmpresaConGerentes['gerentes'][number];

const RUBROS: Record<string, string> = {
  abarroteria: 'Abarrotería', granos: 'Granos', calzado: 'Calzado', farmacia: 'Farmacia', otro: 'Otro',
};
export const nombreRubro = (rubro: string) => RUBROS[rubro] ?? rubro;

const FORMATO = new Intl.DateTimeFormat('es-GT', {
  day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'America/Guatemala',
});

export function textoUltimaEntrada(iso: string | null): string {
  return iso ? `Entró por última vez: ${FORMATO.format(new Date(iso))}` : 'Todavía no ha entrado';
}
