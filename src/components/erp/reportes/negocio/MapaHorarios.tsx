/**
 * MapaHorarios.tsx
 *
 * PROPÓSITO:  Mapa de día por hora: entre más oscuro, más se vendió. Al tocar un cuadro
 *             dice cuánto.
 * POR QUÉ EXISTE: El dueño quiere saber sus horarios de mayor venta (referencia «Busy
 *             Periods», 26-dic-2026).
 * DEPENDE DE: lib/reporteNegocio.ts, lib/reporteVentas.ts (horaTexto)
 * USADO EN:   reportes/negocio/ReporteNegocio.tsx
 */
'use client';

import { useState } from 'react';
import { DIAS_CORTOS, DIAS_LARGOS } from '@/lib/calendarioPedidos';
import { enPlural } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { claveHorario, mapaHorarios, nivelDe, type ReporteNegocio } from '@/lib/reporteNegocio';
import { horaTexto } from '@/lib/reporteVentas';

const TONOS = ['bg-track', 'bg-cielo/20', 'bg-cielo/45', 'bg-cielo/70', 'bg-cielo'] as const;
const CADA_CUANTAS = 3;
const horaCorta = (h: number) => horaTexto(h).replace('. m.', '').replace(' ', '');

export function MapaHorarios({ horarios }: { horarios: ReporteNegocio['horarios'] }) {
  const { horas, celdas, mayor } = mapaHorarios(horarios);
  const [elegida, setElegida] = useState<string | null>(null);
  const vista = (elegida ? celdas.get(elegida) : undefined) ?? mayor;
  if (!mayor || !vista) return <p className="py-8 text-center text-sm text-muted">No hay ventas en este período.</p>;
  const texto = `${DIAS_LARGOS[vista.dia - 1]}, ${horaTexto(vista.hora)}`;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3" aria-live="polite">
        <div>
          <p className="text-xs text-muted">{vista === mayor ? 'Horario de mayor venta' : 'Horario seleccionado'}</p>
          <p className="text-lg font-semibold tracking-tight first-letter:uppercase">{texto}</p>
          <p className="tabular text-sm text-muted">{formatCurrency(vista.total)} · {vista.ventas} {enPlural(vista.ventas, 'venta')}</p>
        </div>
        <div aria-hidden className="flex items-center gap-1.5 text-xs text-muted">Menos {TONOS.map((t) => <span key={t} className={cn('h-3 w-4 rounded', t)} />)} Más</div>
      </div>
      <div role="img" aria-label={`Ventas por día y hora. La mayor: ${DIAS_LARGOS[mayor.dia - 1]}, ${horaTexto(mayor.hora)}, ${formatCurrency(mayor.total)}.`} className="flex flex-col gap-1">
        {DIAS_CORTOS.map((d, i) => (
          <div key={d} className="flex items-center gap-1">
            <span className="w-8 flex-none text-xs text-muted">{d}</span>
            {horas.map((h) => {
              const clave = claveHorario(i + 1, h);
              const c = celdas.get(clave);
              return <span key={h} title={c ? `${horaTexto(h)}: ${formatCurrency(c.total)}` : undefined} onClick={() => setElegida(c ? clave : null)}
                className={cn('h-7 min-w-0 flex-1 rounded-md transition-shadow md:h-8', TONOS[nivelDe(c?.total ?? 0, mayor.total)], c && 'cursor-pointer hover:ring-2 hover:ring-primary', c === vista && 'ring-2 ring-dark')} />;
            })}
          </div>
        ))}
        <div className="flex gap-1 text-xs text-muted" aria-hidden>
          <span className="w-8 flex-none" />
          {horas.map((h, i) => <span key={h} className="min-w-0 flex-1 overflow-visible whitespace-nowrap">{i % CADA_CUANTAS === 0 ? horaCorta(h) : ''}</span>)}
        </div>
      </div>
    </div>
  );
}
