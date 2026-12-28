/**
 * SemanaCalendario.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los siete días del calendario: en PC, siete columnas con sus
 *            tarjetas; en teléfono, una fila de días para elegir uno.
 *
 * POR QUÉ EXISTE: Referencia 12 de la dueña (27-dic-2026). No hay línea de
 *            horas porque los pendientes de la tienda tienen día, no hora.
 *
 * DEPENDE DE: ./EventoCalendario.tsx, lib/calendarioPedidos.ts
 * USADO EN:   ./BloqueCalendario.tsx
 * ---------------------------------------------------------------
 */
import { CalendarHeart } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { DiaDelCalendario } from '@/lib/calendarioDia';
import { DIAS_CORTOS, diaISO, textoDia } from '@/lib/calendarioPedidos';
import { AvisoFestivo, ESTILO_TIPO, TarjetaEvento } from './EventoCalendario';

const MAX_TARJETAS = 4;
const MAX_PUNTOS = 3;

interface DiasProps { dias: DiaDelCalendario[]; hoy: string; onAbrir: (fecha: string) => void }

const numero = (fecha: string) => Number(fecha.slice(8, 10));
const pendientes = (d: DiaDelCalendario) => d.eventos.filter((e) => !e.hecho).length;
const nombreAccesible = (d: DiaDelCalendario, hoy: string) =>
  `${textoDia(d.fecha)}${d.fecha === hoy ? ', hoy' : ''}${d.festivo ? `, feriado, ${d.festivo}` : ''}: ${pendientes(d) === 1 ? '1 pendiente' : `${pendientes(d)} pendientes`}`;

function Columna({ d, hoy, onAbrir }: { d: DiaDelCalendario; hoy: string; onAbrir: (fecha: string) => void }) {
  const esHoy = d.fecha === hoy;
  const resto = d.eventos.length - MAX_TARJETAS;
  return (
    <button type="button" onClick={() => onAbrir(d.fecha)} aria-label={nombreAccesible(d, hoy)}
      className={cn('flex min-h-56 min-w-0 flex-col gap-2 p-1.5 text-left transition-colors hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
        d.fecha < hoy && 'bg-light/60')}>
      <span className={cn('flex items-center justify-center gap-1.5 rounded-tile py-1.5 text-sm font-semibold', esHoy ? 'bg-fuerte text-fuerte-ink' : 'text-muted')}>
        <span className="tabular">{numero(d.fecha)}</span> {DIAS_CORTOS[diaISO(d.fecha) - 1]}
      </span>
      {d.festivo && <AvisoFestivo nombre={d.festivo} />}
      {d.eventos.slice(0, MAX_TARJETAS).map((e) => <TarjetaEvento key={e.id} e={e} hoy={hoy} />)}
      {resto > 0 && <span className="px-2 text-xs font-semibold text-primary dark:text-cielo-claro">{resto} más</span>}
    </button>
  );
}

export function ColumnasSemana({ dias, hoy, onAbrir }: DiasProps) {
  return (
    <div className="hidden grid-cols-7 divide-x divide-line overflow-hidden rounded-card ring-1 ring-line xl:grid">
      {dias.map((d) => <Columna key={d.fecha} d={d} hoy={hoy} onAbrir={onAbrir} />)}
    </div>
  );
}

export function TiraDias({ dias, hoy, onAbrir, elegido }: DiasProps & { elegido: string }) {
  return (
    <div role="group" aria-label="Días de la semana" className="grid grid-cols-7 gap-1">
      {dias.map((d) => {
        const activo = d.fecha === elegido;
        const tipos = [...new Set(d.eventos.filter((e) => !e.hecho).map((e) => e.tipo))].slice(0, MAX_PUNTOS);
        return (
          <button key={d.fecha} type="button" onClick={() => onAbrir(d.fecha)} aria-pressed={activo} aria-label={nombreAccesible(d, hoy)}
            className={cn('flex min-h-16 flex-col items-center gap-0.5 rounded-tile py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              activo ? 'bg-fuerte text-fuerte-ink' : d.fecha === hoy ? 'bg-primary-soft text-dark' : 'text-dark hover:bg-light')}>
            <span className={cn('text-xs', !activo && 'text-muted')}>{DIAS_CORTOS[diaISO(d.fecha) - 1]}</span>
            <span className="tabular text-base font-semibold leading-tight">{numero(d.fecha)}</span>
            {d.festivo && <CalendarHeart size={13} aria-hidden />}
            <span className="flex h-1.5 gap-0.5" aria-hidden>
              {tipos.map((t) => <span key={t} className={cn('size-1.5 rounded-full bg-current', !activo && ESTILO_TIPO[t].tinta)} />)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
