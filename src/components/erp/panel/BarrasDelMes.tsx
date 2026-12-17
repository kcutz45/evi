/**
 * BarrasDelMes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Barras de lo vendido cada día del mes, con hoy resaltado.
 *
 * POR QUÉ EXISTE: «¿Cómo viene el mes?» (pedido del cliente, 17-dic-2026)
 *            se lee mejor con barras que con una tabla. Va en SVG para
 *            que el alto dependa del dato sin usar `style`.
 *
 * DEPENDE DE: lib/barrasMes.ts, lib/formatCurrency.ts, lib/dates.ts
 * USADO EN:   components/erp/panel/VentasDeHoy.tsx
 * ---------------------------------------------------------------
 */
import { ALTO_BARRAS, ANCHO_DIA, DIAS_MAX_MES, barrasDelMes } from '@/lib/barrasMes';
import { fechaLarga } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';

const VIEWBOX = `0 0 ${DIAS_MAX_MES * ANCHO_DIA} ${ALTO_BARRAS}`;

interface BarrasDelMesProps {
  dias: { fecha: string; total: number }[];
  hoy: string;
}

export function BarrasDelMes({ dias, hoy }: BarrasDelMesProps) {
  const barras = barrasDelMes(dias, hoy);
  const mejor = barras.reduce<(typeof barras)[number] | null>((m, b) => (b.total > (m?.total ?? 0) ? b : m), null);
  return (
    <figure className="flex flex-col gap-1.5">
      <svg viewBox={VIEWBOX} preserveAspectRatio="none" role="img" className="h-16 w-full"
        aria-label={`Ventas por día del mes. ${mejor ? `El mejor día fue ${fechaLarga(mejor.fecha)} con ${formatCurrency(mejor.total)}.` : 'Todavía sin ventas.'}`}>
        <rect x="0" y={ALTO_BARRAS - 1} width={DIAS_MAX_MES * ANCHO_DIA} height="1" className="fill-line" />
        {barras.map((b) => (
          <rect key={b.fecha} x={b.x} y={b.y} width={b.ancho} height={b.alto} rx="1.5"
            className={b.esHoy ? 'fill-primary' : 'fill-primary/30'}>
            <title>{`${fechaLarga(b.fecha)}: ${formatCurrency(b.total)}`}</title>
          </rect>
        ))}
      </svg>
      <figcaption className="flex justify-between text-xs font-normal text-muted">
        <span>Día 1</span>
        <span>{mejor ? `Mejor día: ${fechaLarga(mejor.fecha)}` : 'Sin ventas todavía'}</span>
      </figcaption>
    </figure>
  );
}
