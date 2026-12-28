/**
 * BloqueVentasMes.tsx
 *
 * PROPÓSITO:  Bloque principal del Panel: ventas por día en gráfica grande y, al
 *             lado, cuánto se lleva del mes frente al mes pasado a esta fecha.
 * POR QUÉ EXISTE: El dueño pidió un Panel que se entienda de un vistazo, como
 *             las referencias que envió (26-dic-2026).
 * DEPENDE DE: graficas/GraficaDias.tsx, graficas/Medidor.tsx, MarcoBloquePanel.tsx
 * USADO EN:   components/erp/PanelInicio.tsx
 */
'use client';

import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { FORMAS, useFormaWidget } from '@/hooks/useFormaWidget';
import { useMonto } from '@/hooks/useMontosOcultos';
import { cn } from '@/lib/cn';
import { nombreDelMes } from '@/lib/dates';
import { variacion, type VentasHoy } from '@/lib/panelHoy';
import { RUTA_REPORTE_VENTAS } from '@/lib/routes';
import type { TamanoWidget } from '@/lib/widgetsPanel';
import { GraficaDias } from '../graficas/GraficaDias';
import { Medidor } from '../graficas/Medidor';
import { MarcoBloquePanel } from './MarcoBloquePanel';
import { TarjetaChica } from './widgets/TarjetaChica';

const DIAS_SEMANA = 7;
const CIEN = 100;

function Periodo({ semana, onCambiar }: { semana: boolean; onCambiar: (semana: boolean) => void }) {
  const opcion = (activa: boolean) => cn('min-h-11 rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-8',
    activa ? 'bg-fuerte text-fuerte-ink' : 'text-muted hover:text-dark');
  return (
    <div role="group" aria-label="Período" className="inline-flex rounded-full bg-light p-1 ring-1 ring-line">
      <button type="button" aria-pressed={semana} onClick={() => onCambiar(true)} className={opcion(semana)}>Últimos días</button>
      <button type="button" aria-pressed={!semana} onClick={() => onCambiar(false)} className={opcion(!semana)}>Todo el mes</button>
    </div>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="min-w-0 flex-1 rounded-tile bg-surface px-3 py-2.5 ring-1 ring-line">
      <dt className="text-xs text-muted">{titulo}</dt>
      <dd className="tabular mt-0.5 text-base font-semibold tracking-tight text-dark">{valor}</dd>
    </div>
  );
}

export function BloqueVentasMes({ ventas, fecha, tamano }: { ventas: VentasHoy; fecha: string; tamano: TamanoWidget }) {
  const [semana, setSemana] = useState(false);
  const monto = useMonto();
  const { forma } = useFormaWidget('ventas_mes', FORMAS.ventas_mes);
  const mes = nombreDelMes(`${fecha.slice(0, 7)}-01`);
  const anterior = ventas.mes_anterior_a_la_fecha;
  const dias = semana ? ventas.dias.slice(-DIAS_SEMANA) : ventas.dias;
  const promedio = ventas.dias.length > 0 ? ventas.mes / ventas.dias.length : 0;
  if (tamano === 'chico') {
    const cambio = variacion(ventas.mes, anterior);
    return <TarjetaChica titulo={`Ventas de ${mes}`} valor={monto(ventas.mes)} detalle={cambio ? `${cambio.texto} que el mes pasado` : 'Sin mes anterior'} Icon={CalendarDays} href={RUTA_REPORTE_VENTAS} />;
  }
  const grande = tamano === 'grande';
  return (
    <MarcoBloquePanel titulo={`Ventas de ${mes}`} detalle="Total vendido cada día" nombreAccesible="Ventas del mes" enlace={{ href: RUTA_REPORTE_VENTAS }}>
      <div className={cn('grid gap-5', grande && 'lg:grid-cols-3')}>
        <div className="flex min-w-0 flex-col gap-3 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="tabular text-3xl font-semibold leading-tight tracking-tight text-dark">{monto(ventas.mes)}</p>
            <Periodo semana={semana} onCambiar={setSemana} />
          </div>
          <GraficaDias dias={dias} hoy={fecha} forma={forma === 'linea' ? 'linea' : 'barras'} />
        </div>
        {grande && <div className="flex flex-col justify-between gap-4 rounded-card bg-light p-4 ring-1 ring-line">
          <h3 className="text-sm font-semibold text-dark">Comparado con el mes pasado</h3>
          <Medidor porcentaje={anterior > 0 ? (ventas.mes / anterior) * CIEN : null} texto={anterior > 0 ? 'de lo vendido a esta fecha' : 'Sin ventas el mes pasado'} />
          <dl className="flex flex-wrap gap-2">
            <Dato titulo="Mes pasado a hoy" valor={monto(anterior)} />
            <Dato titulo="Promedio por día" valor={monto(promedio)} />
          </dl>
        </div>}
      </div>
    </MarcoBloquePanel>
  );
}
