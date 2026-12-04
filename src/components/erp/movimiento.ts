/**
 * movimiento.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Clases de animación del ERP: entrada en cascada, diálogo
 *            que crece y paso que entra.
 *
 * POR QUÉ EXISTE: docs/ERP_DISENO.md ("Reglas de movimiento"). Inline
 *            style está prohibido, así que los retrasos de la cascada
 *            son clases fijas que Tailwind puede leer. Todo va con
 *            `motion-safe:`: quien pide menos movimiento no lo ve.
 *
 * USADO EN:   components/erp/** (listas, pasos, avisos)
 * ---------------------------------------------------------------
 */

// 40 ms entre tarjeta y tarjeta; de la 8.ª en adelante entran juntas.
const RETRASOS = [
  '[animation-delay:0ms]',
  '[animation-delay:40ms]',
  '[animation-delay:80ms]',
  '[animation-delay:120ms]',
  '[animation-delay:160ms]',
  '[animation-delay:200ms]',
  '[animation-delay:240ms]',
  '[animation-delay:280ms]',
] as const;

export function enCascada(indice: number): string {
  return `motion-safe:animate-sube ${RETRASOS[Math.min(indice, RETRASOS.length - 1)]}`;
}

export const ENTRA_PASO = 'motion-safe:animate-step-in';
export const CRECE = 'motion-safe:animate-crece';
export const APARECE_CHECK = 'motion-safe:animate-pop';
