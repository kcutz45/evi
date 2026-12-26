/**
 * primerNombre.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Primer nombre de una persona, para saludarla.
 *
 * POR QUÉ EXISTE: Lo usan la bienvenida y la despedida.
 *
 * DEPENDE DE: nada
 * USADO EN:   components/auth/EntradaExitosa.tsx, components/auth/Despedida.tsx
 * ---------------------------------------------------------------
 */
export function primerNombre(nombre: string): string {
  return nombre.trim().split(/\s+/)[0] ?? '';
}
