/**
 * GraficaBarras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Barras simples en SVG (una por día o por hora) con su
 *            leyenda abajo y el detalle de cada barra al pasar el mouse.
 *
 * POR QUÉ EXISTE: El Panel «Hoy» y el reporte de ventas dibujan lo mismo
 *            con distinto período; el alto depende del dato sin `style`.
 *
 * DEPENDE DE: lib/barras.ts, lib/cn.ts
 * USADO EN:   components/erp/panel/BarrasDelMes.tsx, components/erp/reportes/ventas/*
 * ---------------------------------------------------------------
 */
import { ALTO_BARRAS, ANCHO_FRANJA, barrasEnFranjas, type ValorBarra } from '@/lib/barras';
import { cn } from '@/lib/cn';

interface GraficaBarrasProps {
  valores: ValorBarra[];
  /** Cuántas franjas caben (31 días, 24 horas): fija el ancho aunque falten datos. */
  franjas: number;
  descripcion: string;
  inicio: string;
  fin: string;
  alto?: 'bajo' | 'alto';
}

export function GraficaBarras({ valores, franjas, descripcion, inicio, fin, alto = 'bajo' }: GraficaBarrasProps) {
  const barras = barrasEnFranjas(valores);
  const ancho = franjas * ANCHO_FRANJA;
  return (
    <figure className="flex flex-col gap-1.5">
      <svg viewBox={`0 0 ${ancho} ${ALTO_BARRAS}`} preserveAspectRatio="none" role="img" aria-label={descripcion}
        className={cn('w-full', alto === 'alto' ? 'h-32 md:h-40' : 'h-16')}>
        <rect x="0" y={ALTO_BARRAS - 1} width={ancho} height="1" className="fill-line" />
        {barras.map((b) => (
          <rect key={b.clave} x={b.x} y={b.y} width={b.ancho} height={b.alto} rx="1.5"
            className={b.resaltada ? 'fill-primary' : 'fill-primary/30'}>
            <title>{b.titulo}</title>
          </rect>
        ))}
      </svg>
      <figcaption className="flex justify-between gap-3 text-xs font-normal text-muted">
        <span>{inicio}</span>
        <span className="text-right">{fin}</span>
      </figcaption>
    </figure>
  );
}
