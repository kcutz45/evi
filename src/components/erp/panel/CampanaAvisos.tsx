/**
 * CampanaAvisos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Estado de la caja (abierta o cerrada) y campana con los pendientes, por prioridad.
 *
 * POR QUÉ EXISTE: Cinco tarjetas de avisos competían con las cifras del día. En la campana se ven cuando se necesitan.
 *
 * DEPENDE DE: hooks/useCerrarAfuera.ts, lib/avisosPanel.ts
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Bell, CheckCircle2, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useId, useState } from 'react';
import { useCerrarAfuera } from '@/hooks/useCerrarAfuera';
import { agruparAvisos, type GrupoAvisos } from '@/lib/avisosPanel';
import { cn } from '@/lib/cn';
import type { TareaHoy } from '@/lib/panelHoy';

const FOCO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

function EstadoCaja({ turno }: { turno: TareaHoy }) {
  const abierta = turno.tono === 'listo';
  return (
    <Link href={turno.href} title={turno.titulo}
      className={cn('inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-3 text-xs font-semibold lg:h-9 lg:min-h-0', FOCO,
        abierta ? 'bg-mint-soft text-mint-dark' : 'bg-gold-soft text-gold-ink')}>
      <span aria-hidden className={cn('size-2 rounded-full', abierta ? 'bg-mint' : 'bg-gold')} />
      {abierta ? 'Caja abierta' : 'Caja cerrada'}
    </Link>
  );
}

function Grupo({ g, onIr }: { g: GrupoAvisos; onIr: () => void }) {
  return (
    <section aria-label={g.titulo}>
      <h3 className="px-3 pb-1 pt-2.5 text-xs font-semibold text-muted">{g.titulo}</h3>
      <ul>
        {g.avisos.map((a) => (
          <li key={a.clave}>
            <Link href={a.href} onClick={onIr} className={cn('flex min-h-12 items-center gap-3 rounded-tile px-3 py-2 hover:bg-light', FOCO)}>
              <span aria-hidden className={cn('size-2.5 flex-none rounded-full', g.urgente ? 'bg-gold' : 'bg-primary/40')} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-snug text-dark">{a.titulo}</span>
                <span className="block text-xs leading-snug text-muted">{a.detalle}</span>
              </span>
              <ChevronRight size={16} className="flex-none text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CampanaAvisos({ tareas, pendientes }: { tareas: TareaHoy[]; pendientes: number | null }) {
  const [abierto, setAbierto] = useState(false);
  const cerrar = () => setAbierto(false);
  const zona = useCerrarAfuera(abierto, cerrar);
  const id = useId();
  const turno = tareas.find((t) => t.clave === 'turno');
  const grupos = agruparAvisos(tareas, pendientes);
  const total = grupos.reduce((n, g) => n + g.avisos.length, 0);
  return (
    <>
      {turno && <EstadoCaja turno={turno} />}
      <div ref={zona}>
        <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} aria-controls={id}
          aria-label={total === 0 ? 'Pendientes: ninguno' : `Pendientes: ${total}`} title="Pendientes"
          className={cn('relative grid size-11 place-items-center rounded-tile bg-surface text-dark ring-1 ring-line hover:bg-track lg:size-9', FOCO)}>
          <Bell size={17} aria-hidden />
          {total > 0 && <span className="tabular absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-xs font-bold text-black">{total}</span>}
        </button>
        {abierto && (
          <div id={id} className="absolute right-0 top-full z-30 mt-2 max-h-[70dvh] w-full max-w-sm overflow-y-auto rounded-sheet bg-surface p-1.5 shadow-float ring-1 ring-line motion-safe:animate-sube">
            <h2 className="px-3 pt-2 text-base font-semibold text-dark">Pendientes</h2>
            {grupos.length === 0
              ? <p className="flex items-center gap-2 p-3 text-sm text-dark"><CheckCircle2 size={17} className="text-mint-dark" aria-hidden /> Todo al día.</p>
              : grupos.map((g) => <Grupo key={g.titulo} g={g} onIr={cerrar} />)}
          </div>
        )}
      </div>
    </>
  );
}
