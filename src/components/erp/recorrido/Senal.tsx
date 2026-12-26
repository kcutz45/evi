/**
 * Senal.tsx
 *
 * PROPÓSITO:  Marco violeta sobre el elemento que explica el recorrido.
 * POR QUÉ EXISTE: Muestra dónde está sin tapar ni bloquear la pantalla.
 *             Se pinta con SVG porque los estilos inline están prohibidos.
 * DEPENDE DE: hooks/useZonaElemento.ts, lib/constants.ts
 * USADO EN:   components/erp/recorrido/RecorridoErp.tsx
 */
'use client';

import { useZonaElemento } from '@/hooks/useZonaElemento';
import { MARGEN_SENAL, RADIO_SENAL } from '@/lib/constants';

export function Senal({ selectores }: { selectores: string[] }) {
  const z = useZonaElemento(selectores);
  if (!z) return null;
  const caja = { x: z.x - MARGEN_SENAL, y: z.y - MARGEN_SENAL, width: z.ancho + MARGEN_SENAL * 2, height: z.alto + MARGEN_SENAL * 2, rx: RADIO_SENAL };
  return (
    <svg className="pointer-events-none fixed inset-0 z-50 size-full print:hidden" aria-hidden>
      <rect {...caja} className="fill-primary/10 stroke-primary/40 stroke-[8] motion-safe:animate-pulse" />
      <rect {...caja} className="fill-none stroke-primary stroke-2" />
    </svg>
  );
}
