/**
 * BloqueCalendario.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Bloque «Calendario» del Dashboard: los próximos siete días con entregas,
 *            pedidos por hacer, pagos, cobros y vencimientos. Al abrir un
 *            día se ve cada pendiente con el botón que lo resuelve.
 *
 * POR QUÉ EXISTE: La dueña quiere ver qué debe tener en cuenta cada día sin
 *            recorrer Compras, Clientes e Inventario (27-dic-2026).
 *
 * DEPENDE DE: hooks/useCalendarioDia.ts (solo el tipo), ./SemanaCalendario.tsx,
 *             ./EventoCalendario.tsx, ../MarcoBloquePanel.tsx
 * USADO EN:   ../widgets/PintarWidget.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { CalendarioDia } from '@/hooks/useCalendarioDia';
import { TEXTO_TIPO } from '@/lib/calendarioDia';
import { textoSemana } from '@/lib/calendarioPedidos';
import { cn } from '@/lib/cn';
import type { TamanoWidget } from '@/lib/widgetsPanel';
import { MarcoBloquePanel } from '../MarcoBloquePanel';
import { TarjetaChica } from '../widgets/TarjetaChica';
import { ESTILO_TIPO } from './EventoCalendario';
import { GadgetCalendario } from './GadgetCalendario';
import { HojaCalendario } from './HojaCalendario';
import { ListaDia } from './ListaDia';
import { ColumnasSemana, TiraDias } from './SemanaCalendario';

const FLECHA = 'grid size-11 flex-none place-items-center rounded-tile ring-1 ring-line transition-colors hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:size-9';
const PASTILLA = 'inline-flex min-h-11 flex-none items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary lg:min-h-9';

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function Filtros({ c }: { c: CalendarioDia }) {
  if (c.tipos.length < 2) return null;
  const opciones = ['todo' as const, ...c.tipos];
  return (
    <div role="group" aria-label="Mostrar en el calendario" className="-mx-4 flex min-w-0 gap-1.5 overflow-x-auto px-4 md:mx-0 md:px-0">
      {opciones.map((o) => (
        <button key={o} type="button" aria-pressed={c.filtro === o} onClick={() => c.setFiltro(o)}
          className={cn(PASTILLA, c.filtro === o ? 'bg-fuerte text-fuerte-ink' : 'bg-track text-dark hover:bg-line')}>
          {o !== 'todo' && <span className={cn('size-2 rounded-full bg-current', c.filtro !== o && ESTILO_TIPO[o].tinta)} aria-hidden />}
          {o === 'todo' ? 'Todo' : TEXTO_TIPO[o].filtro}
        </button>
      ))}
    </div>
  );
}

function Controles({ c }: { c: CalendarioDia }) {
  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
      <Filtros c={c} />
      <div className="flex flex-none items-center justify-end gap-1.5 md:ml-auto">
        {!c.desdeHoy && <button type="button" onClick={c.irAHoy} className={cn(PASTILLA, 'ring-1 ring-line hover:bg-light')}>Hoy</button>}
        <button type="button" onClick={c.anterior} aria-label="Siete días antes" className={FLECHA}><ChevronLeft size={18} aria-hidden /></button>
        <button type="button" onClick={c.siguiente} aria-label="Siete días después" className={FLECHA}><ChevronRight size={18} aria-hidden /></button>
      </div>
    </div>
  );
}

interface Abierto { fecha: string; vista: 'semana' | 'mes' }

function Error({ c }: { c: CalendarioDia }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-gold-soft p-3.5 text-sm font-medium text-gold-ink">
      {c.error} <Button variant="soft" onClick={c.recargar}>Reintentar</Button>
    </div>
  );
}

function Semana({ c, onAbrir }: { c: CalendarioDia; onAbrir: (fecha: string) => void }) {
  const [elegido, setElegido] = useState(c.hoy);
  // Al cambiar de semana: hoy si está a la vista; si no, el primer día.
  const enTira = c.dias.find((d) => d.fecha === elegido) ?? c.dias.find((d) => d.fecha === c.hoy) ?? c.dias[0];
  return (
    <>
      <Controles c={c} />
      <ColumnasSemana dias={c.dias} hoy={c.hoy} onAbrir={onAbrir} />
      {enTira && (
        <div className="flex flex-col gap-3 xl:hidden">
          <TiraDias dias={c.dias} hoy={c.hoy} elegido={enTira.fecha} onAbrir={setElegido} />
          <ListaDia dia={enTira} hoy={c.hoy} onVerTodos={() => onAbrir(enTira.fecha)} />
        </div>
      )}
    </>
  );
}

function Chico({ c, onAbrir }: { c: CalendarioDia; onAbrir: (fecha: string) => void }) {
  const deHoy = c.dias.find((d) => d.fecha === c.hoy)?.eventos.filter((e) => !e.hecho) ?? [];
  const [primero] = deHoy;
  return <TarjetaChica titulo="Pendientes de hoy" valor={c.isLoading || c.error ? '—' : String(deHoy.length)} detalle={c.error ? 'No fue posible cargarlos' : primero?.titulo ?? 'Nada por hoy'} Icon={CalendarDays} onClick={() => onAbrir(c.hoy)} />;
}

export function BloqueCalendario({ c, tamano }: { c: CalendarioDia; tamano: TamanoWidget }) {
  const [abierto, setAbierto] = useState<Abierto | null>(null);
  const abrir = (fecha: string) => setAbierto({ fecha, vista: 'semana' });
  const hoja = abierto && c.companyId && <HojaCalendario companyId={c.companyId} tipos={c.tipos} hoy={c.hoy} inicial={abierto.fecha} vistaInicial={abierto.vista} onCerrar={() => setAbierto(null)} />;
  if (tamano === 'chico') return <><Chico c={c} onAbrir={abrir} />{hoja}</>;
  return (
    <MarcoBloquePanel titulo="Calendario" detalle={mayuscula(textoSemana(c.desde))}
      accion={<button type="button" onClick={() => setAbierto({ fecha: c.hoy, vista: 'mes' })} className="inline-flex min-h-11 flex-none items-center gap-0.5 rounded-tile px-2 text-xs font-medium text-muted transition-colors hover:bg-light hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-8">Ver mes <ChevronRight size={14} aria-hidden /></button>}>
      {c.error ? <Error c={c} /> : (
        <div aria-busy={c.isLoading} className={cn('flex flex-col gap-4 transition-opacity', c.isLoading && 'pointer-events-none opacity-50')}>
          {tamano === 'mediano' ? <GadgetCalendario c={c} onAbrir={abrir} /> : <Semana c={c} onAbrir={abrir} />}
        </div>
      )}
      {hoja}
    </MarcoBloquePanel>
  );
}
