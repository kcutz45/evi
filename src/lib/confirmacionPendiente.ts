/**
 * confirmacionPendiente.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Recordar en este dispositivo a qué correo se envió el código
 *            y a qué hora.
 *
 * POR QUÉ EXISTE: Al ir a leer el correo, el teléfono recarga la página: se
 *            perdía la pantalla del código y el contador volvía a empezar
 *            (dueño, 27-dic-2026).
 *
 * DEPENDE DE: zod
 * USADO EN:   hooks/useConfirmacion.ts, components/auth/RegistroForm.tsx
 * ---------------------------------------------------------------
 */
import { z } from 'zod';

const CLAVE = 'evi-confirmacion';
const UNA_HORA_MS = 60 * 60 * 1000;
export const ESPERA_REENVIO_MS = 60 * 1000;

const pendienteSchema = z.object({ correo: z.string(), enviadoEn: z.number() });
export type ConfirmacionPendiente = z.infer<typeof pendienteSchema>;

// null si no hay, si está dañado o si el código ya venció.
export function leerPendiente(): ConfirmacionPendiente | null {
  try {
    const r = pendienteSchema.safeParse(JSON.parse(localStorage.getItem(CLAVE) ?? 'null'));
    return r.success && Date.now() - r.data.enviadoEn < UNA_HORA_MS ? r.data : null;
  } catch {
    return null;
  }
}

// Sin almacenamiento (modo privado) todo sigue igual, solo que no se recuerda.
export function guardarPendiente(correo: string): void {
  try { localStorage.setItem(CLAVE, JSON.stringify({ correo, enviadoEn: Date.now() })); } catch { /* no se recuerda */ }
}

export function borrarPendiente(): void {
  try { localStorage.removeItem(CLAVE); } catch { /* nada que borrar */ }
}
