/**
 * GadgetCalendario.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El calendario pequeño del Dashboard en teléfono: la semana y lo
 *            próximo de hoy. Al tocarlo se abre completo.
 *
 * POR QUÉ EXISTE: Filtros, flechas y tarjetas juntos llenaban la pantalla y
 *            no se sabía a dónde ver (dueño, 28-dic-2026).
 *
 * DEPENDE DE: ./SemanaCalendario.tsx, ./EventoCalendario.tsx
 * USADO EN:   ./BloqueCalendario.tsx
 * ---------------------------------------------------------------
 */
import { ChevronRight } from 'lucide-react';
import type { CalendarioDia } from '@/hooks/useCalendarioDia';
import { TEXTO_TIPO, type EventoCalendario } from '@/lib/calendarioDia';
import { cn } from '@/lib/cn';
import { ESTILO_TIPO } from './EventoCalendario';
import { TiraDias } from './SemanaCalendario';

const MAX_A_LA_VISTA = 2;

function Renglon({ e }: { e: EventoCalendario }) {
  const { Icon, tinta } = ESTILO_TIPO[e.tipo];
  return (
    <span className="flex items-center gap-2 text-sm">
      <Icon size={15} className={cn('flex-none', tinta)} aria-hidden />
      <span className="min-w-0 flex-1 truncate font-medium text-dark">{e.titulo}</span>
      <span className="flex-none text-xs text-muted">{TEXTO_TIPO[e.tipo].que}</span>
    </span>
  );
}

export function GadgetCalendario({ c, onAbrir }: { c: CalendarioDia; onAbrir: (fecha: string) => void }) {
  const deHoy = c.dias.find((d) => d.fecha === c.hoy)?.eventos.filter((e) => !e.hecho) ?? [];
  const resto = deHoy.length - MAX_A_LA_VISTA;
  return (
    <div className="flex flex-col gap-2">
      <TiraDias dias={c.dias} hoy={c.hoy} elegido={c.hoy} onAbrir={onAbrir} />
      <button type="button" onClick={() => onAbrir(c.hoy)} aria-label="Abrir los pendientes de hoy"
        className="flex min-h-11 items-center gap-2 border-t border-line pt-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          {deHoy.length === 0 && <span className="text-sm text-muted">Hoy no tiene pendientes.</span>}
          {deHoy.slice(0, MAX_A_LA_VISTA).map((e) => <Renglon key={e.id} e={e} />)}
          {resto > 0 && <span className="text-xs text-muted">Y {resto} más para hoy</span>}
        </span>
        <ChevronRight size={17} className="flex-none text-muted" aria-hidden />
      </button>
    </div>
  );
}
