/**
 * BarraAntiguedad.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Barrita SVG proporcional de antigüedad de deuda por
 *            proveedor (al día, 1–30, 31–60 y más de 60 días).
 *
 * POR QUÉ EXISTE: Punto 22: los anchos dinámicos deben ir en SVG con
 *            colores de tokens.ts (AGENTS.md prohíbe style={{ width }}).
 *
 * DEPENDE DE: lib/porPagarTextos.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/porPagar/ListaPorPagar.tsx
 * ---------------------------------------------------------------
 */
import { formatCurrency } from '@/lib/formatCurrency';
import { ANCHO_BARRA_PORCENTAJE } from '@/lib/constants';
import { tramosAntiguedad, type ClaveTramo } from '@/lib/porPagarTextos';
import type { DeudaProveedor } from '@/types/porPagar';

const ALTO_BARRA = 8;
const VIEWBOX_BARRA = `0 0 ${ANCHO_BARRA_PORCENTAJE} ${ALTO_BARRA}`;

const CLASE_TRAMO: Record<ClaveTramo, string> = {
  alDia: 'fill-mint',
  d1a30: 'fill-gold',
  d31a60: 'fill-gold-dark',
  mas60: 'fill-primary',
};

interface BarraAntiguedadProps {
  deuda: Pick<DeudaProveedor, 'alDia' | 'vencido1a30' | 'vencido31a60' | 'vencidoMasDe60'>;
}

export function BarraAntiguedad({ deuda }: BarraAntiguedadProps) {
  const tramos = tramosAntiguedad(deuda);
  if (tramos.length === 0) return null;
  const resumen = tramos.map((t) => `${t.etiqueta} ${formatCurrency(t.monto)}`).join(' · ');
  const vencidos = tramos.filter((t) => t.clave !== 'alDia');
  const leyenda = vencidos.length === 0 ? 'Al día' : vencidos.map((t) => t.etiqueta).join(' · ');
  return (
    <div className="flex flex-col gap-1">
      <svg viewBox={VIEWBOX_BARRA} preserveAspectRatio="none" role="img" aria-label={resumen}
        className="h-2 w-28 overflow-hidden rounded-full">
        <title>{resumen}</title>
        <rect x="0" y="0" width={ANCHO_BARRA_PORCENTAJE} height={ALTO_BARRA} className="fill-track" />
        {tramos.map((t) => (
          <rect key={t.clave} x={t.x} y="0" width={t.ancho} height={ALTO_BARRA} className={CLASE_TRAMO[t.clave]} />
        ))}
      </svg>
      <span className="text-xs font-normal text-muted">{leyenda}</span>
    </div>
  );
}
