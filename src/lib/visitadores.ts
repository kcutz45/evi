/**
 * visitadores.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas del formulario de visitador y paso de la fila de la base a la pantalla.
 *
 * POR QUÉ EXISTE: Los mismos límites de 50_visitadores.sql, explicados antes de guardar.
 *
 * DEPENDE DE: types/visitadores.ts, lib/calendarioPedidos.ts
 * USADO EN:   services/erp/visitadorService.ts, hooks/useVisitadores.ts, components/erp/compras/proveedor/*
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { DIAS_LARGOS } from '@/lib/calendarioPedidos';
import type { FormaVisitador, SupplierVisitorRow, Visitador } from '@/types/visitadores';

const MAX_TEXTO = 80;
const MAX_TELEFONO = 30;

export const FORMA_VISITADOR_VACIA: FormaVisitador = { nombre: '', telefono: '', linea: '', dias: [] };

const esquema = z.object({
  nombre: z.string().trim().min(1, 'Ingrese el nombre.').max(MAX_TEXTO, 'Utilice un nombre más corto.'),
  telefono: z.string().trim().max(MAX_TELEFONO, 'Revise el teléfono.'),
  linea: z.string().trim().max(MAX_TEXTO, 'Utilice un texto más corto.'),
  dias: z.array(z.number().int().min(1).max(DIAS_LARGOS.length)),
});

export type ErroresVisitador = Partial<Record<keyof FormaVisitador, string>>;

export function validarVisitador(f: FormaVisitador): { ok: true; datos: FormaVisitador } | { ok: false; errores: ErroresVisitador } {
  const r = esquema.safeParse(f);
  if (r.success) return { ok: true, datos: r.data };
  const errores: ErroresVisitador = {};
  r.error.issues.forEach((i) => { errores[i.path[0] as keyof FormaVisitador] ??= i.message; });
  return { ok: false, errores };
}

export const aVisitador = (f: SupplierVisitorRow): Visitador => ({
  id: f.id, nombre: f.name, telefono: f.phone, linea: f.product_line, dias: f.visit_days,
});

export const aFormaVisitador = (v: Visitador): FormaVisitador => ({
  nombre: v.nombre, telefono: v.telefono ?? '', linea: v.linea ?? '', dias: v.dias,
});

// "Lácteos · lunes y jueves".
export function detalleVisitador(v: Visitador): string {
  const dias = v.dias.map((d) => DIAS_LARGOS[d - 1]);
  const texto = dias.length > 1 ? `${dias.slice(0, -1).join(', ')} y ${dias[dias.length - 1]}` : dias[0];
  return [v.linea, texto].filter(Boolean).join(' · ');
}
