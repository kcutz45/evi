/**
 * VentasDeHoy.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las tres preguntas del dueño al entrar: cuánto se vendió
 *            hoy (contra ayer a esta misma hora), qué se está vendiendo
 *            y cómo va el mes (contra el mes pasado a la misma fecha).
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) que el Panel sea «el
 *            reporte de hoy». Solo lo ve quien tiene reportes.ver: el
 *            cajero cierra a ciegas y no ve totales.
 *
 * DEPENDE DE: lib/panelHoy.ts, lib/formatCurrency.ts, components/erp/panel/BarrasDelMes.tsx
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { cantidadConUnidad, variacion, type VentasHoy } from '@/lib/panelHoy';
import { BarrasDelMes } from './BarrasDelMes';

const TARJETA = 'flex flex-col gap-2 rounded-card bg-surface p-4 shadow-card ring-1 ring-line md:p-5';

function Comparacion({ actual, base, contra }: { actual: number; base: number; contra: string }) {
  const v = variacion(actual, base);
  if (!v) return <p className="text-xs font-normal text-muted">{contra}: sin ventas para comparar</p>;
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-xs font-normal text-muted">
      <span className={cn('rounded-full px-2 py-0.5 font-semibold', v.sube ? 'bg-mint-soft text-mint-ink' : 'bg-gold-soft text-gold-ink')}>{v.texto}</span>
      {contra} ({formatCurrency(base)})
    </p>
  );
}

function MasVendido({ top }: { top: VentasHoy['top'] }) {
  if (top.length === 0) return <p className="text-sm font-normal text-muted">Todavía no hay ventas hoy.</p>;
  return (
    <ol className="flex flex-col divide-y divide-line">
      {top.map((t, i) => (
        <li key={t.producto} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-track text-xs font-semibold text-dark">{i + 1}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-dark">{t.producto}</span>
            <span className="block text-xs font-normal text-muted">{cantidadConUnidad(t.unidades, t.unidad)}</span>
          </span>
          <span className="shrink-0 text-sm font-semibold tabular-nums text-dark">{formatCurrency(t.total)}</span>
        </li>
      ))}
    </ol>
  );
}

interface VentasDeHoyProps {
  ventas: VentasHoy;
  hoy: string;
}

export function VentasDeHoy({ ventas, hoy }: VentasDeHoyProps) {
  const promedio = ventas.ventas_hoy > 0 ? ventas.hoy / ventas.ventas_hoy : 0;
  return (
    <section aria-label="Ventas" className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <article className={TARJETA}>
        <h2 className="text-sm font-medium text-muted">Vendido hoy</h2>
        <p className="text-3xl font-semibold tracking-tighter tabular-nums text-dark">{formatCurrency(ventas.hoy)}</p>
        <p className="text-xs font-normal text-muted">
          {ventas.ventas_hoy === 1 ? '1 venta' : `${ventas.ventas_hoy} ventas`}
          {ventas.ventas_hoy > 0 && ` · promedio ${formatCurrency(promedio)}`}
        </p>
        <Comparacion actual={ventas.hoy} base={ventas.ayer_a_esta_hora} contra="Ayer a esta hora" />
      </article>
      <article className={TARJETA}>
        <h2 className="text-sm font-medium text-muted">El mes hasta hoy</h2>
        <p className="text-3xl font-semibold tracking-tighter tabular-nums text-dark">{formatCurrency(ventas.mes)}</p>
        <Comparacion actual={ventas.mes} base={ventas.mes_anterior_a_la_fecha} contra="Mes pasado a la misma fecha" />
        <BarrasDelMes dias={ventas.dias} hoy={hoy} />
      </article>
      <article className={cn(TARJETA, 'md:col-span-2 xl:col-span-1')}>
        <h2 className="text-sm font-medium text-muted">Lo más vendido hoy</h2>
        <MasVendido top={ventas.top} />
      </article>
    </section>
  );
}
