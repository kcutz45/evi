/**
 * HojaCalendario.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El calendario abierto: el mes completo o solo la semana y,
 *            debajo, lo que toca hacer el día elegido.
 *
 * POR QUÉ EXISTE: El dueño lo quiere como el del teléfono (28-dic-2026): un
 *            gadget que se despliega, se achica o se agranda, y al tocar un
 *            día muestra sus pendientes. Por eso, al elegir un día en el mes,
 *            se encoge a la semana y queda lugar para la lista.
 *
 * DEPENDE DE: hooks/useCalendarioMes.ts, ./ListaDia.tsx
 * USADO EN:   ./BloqueCalendario.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CalendarHeart, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { useCalendarioMes } from '@/hooks/useCalendarioMes';
import type { DiaDelCalendario, TipoCalendario } from '@/lib/calendarioDia';
import { DIAS_CORTOS, semanaDe, sumarDias, textoDia, textoDiaLargo } from '@/lib/calendarioPedidos';
import { cn } from '@/lib/cn';
import { DIAS_POR_SEMANA } from '@/lib/constants';
import { etiquetaDeMes, moverMes } from '@/lib/dates';
import { CRECE } from '../../movimiento';
import { ESTILO_TIPO } from './EventoCalendario';
import { ListaDia } from './ListaDia';

type Vista = 'semana' | 'mes';
const MAX_PUNTOS = 3;
const FOCO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const FLECHA = cn('grid size-11 flex-none place-items-center rounded-tile ring-1 ring-line hover:bg-light lg:size-9', FOCO);
const inicioDeMes = (fecha: string) => `${fecha.slice(0, 7)}-01`;

function Dia({ d, hoy, activo, delMes, onElegir }: { d: DiaDelCalendario; hoy: string; activo: boolean; delMes: boolean; onElegir: () => void }) {
  // De los días que ya pasaron no se marca nada: lo que sigue pendiente se ve en hoy.
  const porHacer = d.fecha < hoy ? [] : d.eventos.filter((e) => !e.hecho);
  const tipos = [...new Set(porHacer.map((e) => e.tipo))].slice(0, MAX_PUNTOS);
  return (
    <button type="button" onClick={onElegir} aria-pressed={activo}
      aria-label={`${textoDia(d.fecha)}${d.festivo ? `, feriado, ${d.festivo}` : ''}: ${porHacer.length} por hacer`}
      className={cn('flex h-12 flex-col items-center justify-center gap-0.5 rounded-tile transition-colors', FOCO,
        activo ? 'bg-fuerte text-fuerte-ink' : d.fecha === hoy ? 'bg-primary-soft text-dark' : 'text-dark hover:bg-light', !delMes && !activo && 'opacity-40')}>
      <span className="tabular text-base font-semibold leading-tight">{Number(d.fecha.slice(8))}</span>
      <span className="flex h-3 items-center gap-0.5" aria-hidden>
        {d.festivo && <CalendarHeart size={12} />}
        {tipos.map((t) => <span key={t} className={cn('size-1.5 rounded-full bg-current', !activo && ESTILO_TIPO[t].tinta)} />)}
      </span>
    </button>
  );
}

function Cuadricula({ dias, vista, dia, hoy, onElegir }: { dias: DiaDelCalendario[]; vista: Vista; dia: string; hoy: string; onElegir: (fecha: string) => void }) {
  return (
    <div>
      <div className="grid grid-cols-7 pb-1 text-center text-xs text-muted" aria-hidden>{DIAS_CORTOS.map((n) => <span key={n}>{n}</span>)}</div>
      <div key={vista} role="group" aria-label={vista === 'mes' ? 'Días del mes' : 'Días de la semana'} className={cn('grid grid-cols-7 gap-1', CRECE)}>
        {dias.map((d) => <Dia key={d.fecha} d={d} hoy={hoy} activo={d.fecha === dia} delMes={vista === 'semana' || d.fecha.slice(0, 7) === dia.slice(0, 7)} onElegir={() => onElegir(d.fecha)} />)}
      </div>
    </div>
  );
}

function Mover({ mes, conHoy, onHoy, onMover }: { mes: string; conHoy: boolean; onHoy: () => void; onMover: (pasos: number) => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <p aria-live="polite" className="min-w-0 flex-1 truncate text-base font-semibold text-dark">{etiquetaDeMes(mes)}</p>
      {conHoy && <button type="button" onClick={onHoy} className={cn('min-h-11 rounded-full px-3.5 text-xs font-semibold ring-1 ring-line hover:bg-light lg:min-h-9', FOCO)}>Hoy</button>}
      <button type="button" onClick={() => onMover(-1)} aria-label="Anterior" className={FLECHA}><ChevronLeft size={18} aria-hidden /></button>
      <button type="button" onClick={() => onMover(1)} aria-label="Siguiente" className={FLECHA}><ChevronRight size={18} aria-hidden /></button>
    </div>
  );
}

// Achica o agranda el calendario, como la manija del teléfono.
function Manija({ vista, onCambiar }: { vista: Vista; onCambiar: () => void }) {
  const Icono = vista === 'mes' ? ChevronUp : ChevronDown;
  return (
    <button type="button" onClick={onCambiar} className={cn('-my-2 flex min-h-11 items-center justify-center gap-1 rounded-tile text-xs font-semibold text-primary hover:bg-light dark:text-cielo-claro', FOCO)}>
      <Icono size={16} aria-hidden /> {vista === 'mes' ? 'Ver solo la semana' : 'Ver el mes'}
    </button>
  );
}

interface HojaCalendarioProps { companyId: string; tipos: TipoCalendario[]; hoy: string; inicial: string; vistaInicial: Vista; onCerrar: () => void }

export function HojaCalendario({ companyId, tipos, hoy, inicial, vistaInicial, onCerrar }: HojaCalendarioProps) {
  const [dia, setDia] = useState(inicial);
  const [vista, setVista] = useState<Vista>(vistaInicial);
  const mes = inicioDeMes(dia);
  const c = useCalendarioMes(companyId, tipos, mes, hoy);
  const semana = semanaDe(dia);
  const elegido = c.dias.find((d) => d.fecha === dia);
  const mover = (pasos: number) => {
    const destino = vista === 'mes' ? moverMes(mes, pasos) : sumarDias(dia, pasos * DIAS_POR_SEMANA);
    setDia(vista === 'mes' && destino === inicioDeMes(hoy) ? hoy : destino);
  };
  return (
    <Hoja lateral titulo="Calendario" onCerrar={onCerrar}>
      <Mover mes={mes} conHoy={dia !== hoy} onHoy={() => setDia(hoy)} onMover={mover} />
      <Cuadricula dias={vista === 'mes' ? c.dias : c.dias.filter((d) => semana.includes(d.fecha))} vista={vista} dia={dia} hoy={hoy}
        onElegir={(fecha) => { setDia(fecha); setVista('semana'); }} />
      <Manija vista={vista} onCambiar={() => setVista((v) => (v === 'mes' ? 'semana' : 'mes'))} />
      <section aria-busy={c.isLoading} className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-dark first-letter:uppercase">{dia === hoy ? 'Hoy, ' : ''}{textoDiaLargo(dia)}</h3>
        {c.error && <p role="alert" className="flex items-center justify-between gap-2 text-sm font-medium text-gold-ink">{c.error} <Button variant="soft" onClick={c.recargar}>Reintentar</Button></p>}
        {!c.error && c.isLoading && <p role="status" className="py-3 text-center text-sm text-muted">Cargando…</p>}
        {!c.error && !c.isLoading && elegido && <ListaDia dia={elegido} hoy={hoy} />}
      </section>
    </Hoja>
  );
}
