/**
 * ajustesImpresion.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Qué papel usa la impresora de tickets y cuántas copias salen.
 *
 * POR QUÉ EXISTE: Hay impresoras de 58 y de 80 mm, y cada caja tiene la suya (dueño, 28-dic-2026).
 *
 * DEPENDE DE: nada
 * USADO EN:   hooks/useAjustesImpresion.ts, components/erp/impresion/*, vender/Ticket80mm.tsx
 * ---------------------------------------------------------------
 */
export const PAPELES = [58, 80] as const;
export type Papel = (typeof PAPELES)[number];

export const COPIAS = [1, 2, 3] as const;
export type Copias = (typeof COPIAS)[number];

export interface AjustesImpresion { papel: Papel; copias: Copias }

export const AJUSTES_IMPRESION: AjustesImpresion = { papel: 80, copias: 1 };

/** Lo guardado en el dispositivo puede venir dañado o de otra versión: lo que no sirva vuelve a lo normal. */
export function ajustesValidos(guardado: unknown): AjustesImpresion {
  const g = (typeof guardado === 'object' && guardado !== null ? guardado : {}) as Partial<Record<keyof AjustesImpresion, unknown>>;
  return {
    papel: PAPELES.find((p) => p === g.papel) ?? AJUSTES_IMPRESION.papel,
    copias: COPIAS.find((c) => c === g.copias) ?? AJUSTES_IMPRESION.copias,
  };
}

export const textoPapel = (papel: Papel) => `${papel} mm`;
export const textoCopias = (copias: Copias) => (copias === 1 ? '1 copia' : `${copias} copias`);
