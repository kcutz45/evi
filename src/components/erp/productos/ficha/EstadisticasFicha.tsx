/**
 * EstadisticasFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventas del producto en el intervalo elegido: cifras, gráfica, mejores fechas y días de la semana.
 *
 * POR QUÉ EXISTE: El dueño quiere saber cuándo se vende más cada producto sin salir de su ficha.
 *
 * DEPENDE DE: hooks/useVentasProducto.ts, lib/historialProducto.ts, components/erp/GraficaBarras.tsx
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { TrendingUp } from 'lucide-react';
import { useVentasProducto } from '@/hooks/useVentasProducto';
import type { CifraFranja } from '@/lib/cifrasDetalle';
import { cn } from '@/lib/cn';
import { fechaConAnio } from '@/lib/dates';
import { variantesDe } from '@/lib/fichaResumen';
import { formatCurrency } from '@/lib/formatCurrency';
import { mejoresFechas, ventasPorDiaSemana } from '@/lib/historialProducto';
import { enPresentaciones } from '@/lib/inventario';
import type { VentasProducto } from '@/services/erp/reporteService';
import type { FichaProducto } from '@/types/precios';
import { EstadoErp } from '../../EstadoErp';
import { GraficaPeriodo } from '../../ficha/GraficaPeriodo';
import { IntervaloFicha } from '../../ficha/IntervaloFicha';
import { FranjaDatos } from '../../ficha/FranjaDatos';
import { VacioErp } from '../../VacioErp';
import { TARJETA_FICHA } from './estilosFicha';

const porcentaje = (ganancia: number, total: number) => (total > 0 ? ` (${Math.round((ganancia / total) * 1000) / 10}%)` : '');

function cifras(d: VentasProducto, f: FichaProducto): CifraFranja[] {
  const ganancia = d.total - d.costo;
  const pendiente = d.porCobrar.total;
  return [
    { texto: 'Vendido', valor: formatCurrency(d.total), nota: pendiente > 0 ? `Por cobrar: ${formatCurrency(pendiente)}` : undefined },
    { texto: 'Cantidad', valor: enPresentaciones(d.unidades, f.producto), nota: `En ${d.ventas} venta${d.ventas === 1 ? '' : 's'}` },
    { texto: 'Costo de lo vendido', valor: formatCurrency(d.costo) },
    { texto: 'Ganancia', valor: `${formatCurrency(ganancia)}${porcentaje(ganancia, d.total)}`, tono: ganancia > 0 ? 'favor' : 'atender' },
  ];
}

function MejoresFechas({ d, f }: { d: VentasProducto; f: FichaProducto }) {
  return (
    <section className={TARJETA_FICHA} aria-label="Fechas de más venta">
      <h2 className="font-semibold">Fechas de más venta</h2>
      <ol className="flex flex-col divide-y divide-line">
        {mejoresFechas(d.dias).map((x) => (
          <li key={x.fecha} className="flex items-baseline justify-between gap-3 py-2 text-sm">
            <span><span className="font-semibold">{fechaConAnio(x.fecha)}</span> <span className="block text-xs text-muted">{enPresentaciones(x.unidades, f.producto)}</span></span>
            <span className="font-semibold"><CifraTabla monto={x.total} /></span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function DiasSemana({ d }: { d: VentasProducto }) {
  const dias = ventasPorDiaSemana(d.dias);
  const mayor = Math.max(...dias.map((x) => x.total));
  return (
    <section className={TARJETA_FICHA} aria-label="Ventas por día de la semana">
      <h2 className="font-semibold">Días de la semana</h2>
      <ul className="flex flex-col gap-2">
        {dias.map((x) => (
          <li key={x.dia} className="grid grid-cols-[5.5rem_minmax(0,1fr)_6rem] items-center gap-3 text-sm">
            <span className={x.total === mayor ? 'font-semibold' : 'text-muted'}>{x.dia}</span>
            <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden className="h-2 w-full">
              <rect width="100" height="8" rx="2" className="fill-track" />
              <rect width={mayor > 0 ? (x.total / mayor) * 100 : 0} height="8" rx="2" className={x.total === mayor ? 'fill-cielo' : 'fill-cielo/40'} />
            </svg>
            <span><CifraTabla monto={x.total} /></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function EstadisticasFicha({ companyId, ficha }: { companyId: string; ficha: FichaProducto }) {
  const v = useVentasProducto(companyId, variantesDe(ficha));
  const d = v.data;
  return (
    <div className="flex flex-col gap-4">
      <IntervaloFicha v={v} />
      {v.error ? <EstadoErp tipo="error" titulo="No fue posible cargar las ventas" mensaje={v.error} onReintentar={v.recargar} />
        : !d ? <EstadoErp tipo="cargando" />
          : d.ventas === 0 && !v.isLoading ? <VacioErp Icon={TrendingUp} mensaje="Sin ventas en este intervalo." />
            : (
              // Al cambiar el intervalo quedan las cifras anteriores, atenuadas, hasta que llegan las nuevas.
              <div aria-busy={v.isLoading} className={cn('flex flex-col gap-4 transition-opacity', v.isLoading && 'opacity-50')}>
                <FranjaDatos cifras={cifras(d, ficha)} etiqueta="Ventas y ganancia" />
                <GraficaPeriodo que="Ventas" dias={d.dias} desde={v.desde} hasta={v.hasta} />
                <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2"><MejoresFechas d={d} f={ficha} /><DiasSemana d={d} /></div>
              </div>
            )}
    </div>
  );
}
