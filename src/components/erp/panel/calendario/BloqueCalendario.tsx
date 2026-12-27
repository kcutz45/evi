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
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import type { CalendarioDia } from '@/hooks/useCalendarioDia';
import { TEXTO_TIPO, type DiaDelCalendario } from '@/lib/calendarioDia';
import { textoDiaLargo, textoSemana } from '@/lib/calendarioPedidos';
import { cn } from '@/lib/cn';
import { MarcoBloquePanel, type ControlesAjusteBloque } from '../MarcoBloquePanel';
import { ESTILO_TIPO, RenglonEvento } from './EventoCalendario';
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

// En teléfono el bloque muestra los primeros y el resto se abre en la hoja: así no empuja lo demás del Dashboard.
const MAX_EN_BLOQUE = 3;

function ListaDia({ dia, hoy, onVerTodos }: { dia: DiaDelCalendario; hoy: string; onVerTodos?: () => void }) {
  if (dia.eventos.length === 0) return <p className="py-3 text-center text-sm text-muted">Sin pendientes este día.</p>;
  const visibles = onVerTodos ? dia.eventos.slice(0, MAX_EN_BLOQUE) : dia.eventos;
  const resto = dia.eventos.length - visibles.length;
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-2">{visibles.map((e) => <RenglonEvento key={e.id} e={e} hoy={hoy} />)}</ul>
      {resto > 0 && <Button variant="soft" onClick={onVerTodos}>Ver {resto} más</Button>}
    </div>
  );
}

export function BloqueCalendario({ c, ajuste }: { c: CalendarioDia; ajuste?: ControlesAjusteBloque }) {
  const [elegido, setElegido] = useState(c.hoy);
  const [abierto, setAbierto] = useState<string | null>(null);
  // Al cambiar de semana: hoy si está a la vista; si no, el primer día.
  const enTira = c.dias.find((d) => d.fecha === elegido) ?? c.dias.find((d) => d.fecha === c.hoy) ?? c.dias[0];
  const enHoja = c.dias.find((d) => d.fecha === abierto);
  return (
    <MarcoBloquePanel titulo="Calendario" detalle={mayuscula(textoSemana(c.desde))} ajuste={ajuste}>
      <Controles c={c} />
      {c.error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-gold-soft p-3.5 text-sm font-medium text-gold-ink">
          {c.error} <Button variant="soft" onClick={c.recargar}>Reintentar</Button>
        </div>
      ) : (
        <div aria-busy={c.isLoading} className={cn('flex flex-col gap-3 transition-opacity', c.isLoading && 'pointer-events-none opacity-50')}>
          <ColumnasSemana dias={c.dias} hoy={c.hoy} onAbrir={setAbierto} />
          {enTira && (
            <>
              <TiraDias dias={c.dias} hoy={c.hoy} elegido={enTira.fecha} onAbrir={setElegido} />
              <div className="xl:hidden"><ListaDia dia={enTira} hoy={c.hoy} onVerTodos={() => setAbierto(enTira.fecha)} /></div>
            </>
          )}
        </div>
      )}
      {enHoja && (
        <Hoja lateral titulo={mayuscula(textoDiaLargo(enHoja.fecha))} subtitulo={enHoja.fecha === c.hoy ? 'Hoy' : undefined} onCerrar={() => setAbierto(null)}>
          <ListaDia dia={enHoja} hoy={c.hoy} />
        </Hoja>
      )}
    </MarcoBloquePanel>
  );
}
