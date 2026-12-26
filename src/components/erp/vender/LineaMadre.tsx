/**
 * LineaMadre.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto madre dentro del ticket: nombre, subtotal y
 *            botón de eliminar producto; debajo, cada presentación con
 *            selector rápido para cambiar todas las piezas (ej. Unidad ↔
 *            Docena) en 1 clic, más desglose por sabor editable.
 *
 * POR QUÉ EXISTE: Si el cajero se equivoca de presentación o de ítem
 *            (en 1 sabor o en 16 sabores), debe poder corregir toda la
 *            línea o borrarla con un clic sin desarmar pieza por pieza.
 *
 * DEPENDE DE: lib/lineasMadre.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/TicketVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRightLeft, ChevronDown, Minus, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { enPlural } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentacion, nombreSabor, porPresentacion, totalDeLineas, type LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import { presentacionDe } from '@/lib/ticketMadre';

interface LineaMadreProps {
  producto: ProductoMadre;
  lineas: LineaCobro[];
  onQuitar: (piezaId: number) => void;
  onQuitarTodas: (ids: number[]) => void;
  onSumar: (productoId: string, varianteId: string, presentacionId: string) => boolean;
  onCambiar: (piezaId: number, presentacionId: string) => boolean;
  onCambiarTodas: (ids: number[], presentacionId: string) => boolean;
}

const ACCION = 'inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface px-3.5 text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track lg:h-8 lg:min-h-0 lg:px-3';
const MINI = 'grid size-11 place-items-center rounded-tile bg-light text-dark ring-1 ring-line transition-colors hover:bg-track lg:size-7';

function AccionesSabor({ p, linea, varianteId, onQuitar, onQuitarTodas, onSumar, onCambiar, onCambiarTodas, onHecho }: {
  p: ProductoMadre; linea: LineaCobro; varianteId: string;
  onQuitar: (id: number) => void; onQuitarTodas: (ids: number[]) => void;
  onSumar: LineaMadreProps['onSumar']; onCambiar: LineaMadreProps['onCambiar'];
  onCambiarTodas: LineaMadreProps['onCambiarTodas']; onHecho: () => void;
}) {
  const [noAlcanza, setNoAlcanza] = useState(false);
  const suyas = linea.piezas.filter((x) => x.varianteId === varianteId);
  const pieza = suyas[suyas.length - 1];
  if (!pieza) return null;
  const otras = p.presentaciones.filter((x) => x.id !== pieza.presentacionId);
  const ids = suyas.map((x) => x.id);
  const cambiarVarias = (presId: string) => { if (onCambiarTodas(ids, presId)) onHecho(); else setNoAlcanza(true); };
  const cambiarUna = (presId: string) => { if (onCambiar(pieza.id, presId)) onHecho(); else setNoAlcanza(true); };
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-tile bg-light px-3 py-2 ring-1 ring-line">
      <div className="flex items-center gap-1.5">
        <button type="button" tabIndex={-1} className={MINI} aria-label="Quitar uno"
          onClick={() => { setNoAlcanza(false); onQuitar(pieza.id); if (suyas.length <= 1) onHecho(); }}><Minus size={13} aria-hidden /></button>
        <span className="tabular min-w-[1.5rem] text-center text-xs font-semibold text-dark">{suyas.length}</span>
        <button type="button" tabIndex={-1} className={MINI} aria-label="Sumar uno"
          onClick={() => setNoAlcanza(!onSumar(p.productoId, varianteId, pieza.presentacionId))}><Plus size={13} aria-hidden /></button>
      </div>
      {otras.map((x) => (
        <button key={x.id} type="button" className={ACCION} onClick={() => (suyas.length > 1 ? cambiarVarias(x.id) : cambiarUna(x.id))}>
          <ArrowRightLeft size={12} aria-hidden /> {suyas.length > 1 ? `Pasar las ${suyas.length} a ${x.nombre.toLowerCase()}` : `Pasar a ${x.nombre.toLowerCase()}`}
        </button>
      ))}
      <button type="button" className={ACCION} onClick={() => { onQuitarTodas(ids); onHecho(); }}>
        <Trash2 size={12} aria-hidden /> Quitar {suyas.length > 1 ? suyas.length : ''}
      </button>
      {noAlcanza && <span role="alert" className="text-xs font-medium text-gold-ink">No alcanza la existencia.</span>}
    </div>
  );
}

function PanelCambiarFila({ p, linea, onCambiarTodas, onQuitarTodas, onHecho }: {
  p: ProductoMadre; linea: LineaCobro;
  onCambiarTodas: LineaMadreProps['onCambiarTodas']; onQuitarTodas: (ids: number[]) => void; onHecho: () => void;
}) {
  const [noAlcanza, setNoAlcanza] = useState(false);
  const ids = linea.piezas.map((x) => x.id);
  const otras = p.presentaciones.filter((x) => x.id !== linea.presentacion.id);
  const cambiar = (presId: string) => { if (onCambiarTodas(ids, presId)) onHecho(); else setNoAlcanza(true); };
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-tile bg-light px-3 py-2 ring-1 ring-line">
      {otras.map((x) => (
        <button key={x.id} type="button" className={ACCION} onClick={() => cambiar(x.id)}>
          <ArrowRightLeft size={12} aria-hidden /> Pasar {ids.length > 1 ? `todas (${ids.length})` : ''} a {x.nombre.toLowerCase()}
        </button>
      ))}
      <button type="button" className={ACCION} onClick={() => { onQuitarTodas(ids); onHecho(); }}>
        <Trash2 size={12} aria-hidden /> Quitar línea
      </button>
      {noAlcanza && <span role="alert" className="text-xs font-medium text-gold-ink">No alcanza la existencia para cambiar todas.</span>}
    </div>
  );
}

function ControlesUnSabor({ p, linea, onQuitar, onSumar, onSinStock }: {
  p: ProductoMadre; linea: LineaCobro; onQuitar: (id: number) => void;
  onSumar: LineaMadreProps['onSumar']; onSinStock: () => void;
}) {
  const ultima = linea.piezas[linea.piezas.length - 1];
  if (!ultima) return null;
  const pres = presentacionDe(p, ultima.presentacionId)?.id ?? linea.presentacion.id;
  return (
    <div className="flex items-center gap-1">
      <button type="button" tabIndex={-1} className={MINI} aria-label="Quitar uno" onClick={() => onQuitar(ultima.id)}><Minus size={13} aria-hidden /></button>
      <span className="tabular min-w-[1.75rem] text-center text-sm font-semibold text-dark">{linea.cantidad}</span>
      <button type="button" tabIndex={-1} className={MINI} aria-label="Sumar uno"
        onClick={() => { if (!onSumar(p.productoId, ultima.varianteId, pres)) onSinStock(); }}><Plus size={13} aria-hidden /></button>
    </div>
  );
}

function ChipsSabores({ p, factor, sabores, abierto, onElegir }: {
  p: ProductoMadre; factor: number; sabores: [string, number][]; abierto: string | null; onElegir: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {sabores.map(([id, n]) => (
        <button key={id} type="button" tabIndex={-1} aria-expanded={abierto === id} onClick={() => onElegir(id)}
          className={cn('tabular min-h-11 rounded-full px-3 text-xs font-medium ring-1 transition-colors lg:h-7 lg:min-h-0 lg:px-2.5',
            abierto === id ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-light text-muted ring-line hover:bg-track hover:text-dark')}>
          {nombreSabor(p, id)} {enPresentacion(n, factor)}
        </button>
      ))}
    </div>
  );
}

function Fila({ p, linea, simple, onQuitar, onQuitarTodas, onSumar, onCambiar, onCambiarTodas }: { p: ProductoMadre; linea: LineaCobro; simple: boolean } & Omit<LineaMadreProps, 'producto' | 'lineas'>) {
  const [panel, setPanel] = useState<'fila' | string | null>(null);
  const [sinStock, setSinStock] = useState(false);
  const sabores = Object.entries(linea.sabores).filter(([, n]) => n > 0);
  const variosSabores = p.variantes.length > 1;
  const alternar = (clave: 'fila' | string) => { setSinStock(false); setPanel((a) => (a === clave ? null : clave)); };
  const puedeCambiarPres = p.presentaciones.length > 1;
  return (
    <li className="flex flex-col gap-2 py-2">
      <div className="flex flex-wrap items-center gap-2">
        {!variosSabores && (
          <ControlesUnSabor p={p} linea={linea} onQuitar={(id) => { setSinStock(false); onQuitar(id); }}
            onSumar={onSumar} onSinStock={() => setSinStock(true)} />
        )}
        <button type="button" tabIndex={-1} disabled={!puedeCambiarPres} onClick={() => puedeCambiarPres && alternar('fila')}
          className={cn('flex min-h-11 min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-left lg:min-h-0', puedeCambiarPres && 'group')}>
          <span className={cn('tabular inline-flex max-w-full items-center gap-1 text-sm font-medium text-dark',
            puedeCambiarPres && 'rounded-tile bg-light px-2 py-0.5 ring-1 ring-line transition-colors group-hover:bg-track')}>
            <span className="truncate">{variosSabores ? `${linea.cantidad} ` : ''}{enPlural(linea.cantidad, linea.presentacion.nombre)}</span>
            {puedeCambiarPres && <ChevronDown size={13} className="shrink-0 text-muted" aria-hidden />}
          </span>
          <span className="tabular whitespace-nowrap text-xs font-normal text-muted">{linea.precio === null ? '' : `a ${formatCurrency(linea.precio)}`}</span>
        </button>
        {(!simple || linea.precio === null) && (
          <span className={cn('tabular shrink-0 whitespace-nowrap text-sm font-semibold', linea.precio === null ? 'text-gold-ink' : 'text-dark')}>
            {linea.precio === null ? 'Sin precio' : formatCurrency(totalDeLineas([linea]))}
          </span>
        )}
      </div>
      {sinStock && <span role="alert" className="text-xs font-medium text-gold-ink">No alcanza la existencia para sumar más.</span>}
      {variosSabores && <ChipsSabores p={p} factor={linea.presentacion.factor} sabores={sabores} abierto={panel === 'fila' ? null : panel} onElegir={alternar} />}
      {panel === 'fila' && <PanelCambiarFila p={p} linea={linea} onCambiarTodas={onCambiarTodas} onQuitarTodas={onQuitarTodas} onHecho={() => setPanel(null)} />}
      {panel && panel !== 'fila' && (
        <AccionesSabor p={p} linea={linea} varianteId={panel} onQuitar={onQuitar} onQuitarTodas={onQuitarTodas}
          onSumar={onSumar} onCambiar={onCambiar} onCambiarTodas={onCambiarTodas} onHecho={() => setPanel(null)} />
      )}
    </li>
  );
}

export function LineaMadre({ producto: p, lineas, onQuitar, onQuitarTodas, onSumar, onCambiar, onCambiarTodas }: LineaMadreProps) {
  const todasIds = lineas.flatMap((l) => l.piezas.map((x) => x.id));
  const filas = porPresentacion(lineas);
  const simple = filas.length === 1 && p.variantes.length === 1;
  return (
    <li className="rounded-sheet bg-surface px-3.5 py-2.5 shadow-card ring-1 ring-line">
      <div className="flex items-center gap-2 border-b border-line/70 pb-2">
        <span className="min-w-0 flex-1 truncate text-sm font-semibold tracking-tight text-dark sm:text-base">{p.nombre}</span>
        <span className="tabular text-sm font-semibold tracking-tight text-dark sm:text-base">{formatCurrency(totalDeLineas(lineas))}</span>
        <button type="button" aria-label={`Eliminar ${p.nombre} del ticket`} onClick={() => onQuitarTodas(todasIds)}
          className="grid size-11 flex-none place-items-center rounded-tile text-muted transition-colors hover:bg-track hover:text-dark lg:size-8">
          <Trash2 size={14} aria-hidden />
        </button>
      </div>
      <ul className="divide-y divide-line/70">
        {filas.map((l, i) => (
          <Fila key={`${l.presentacion.id}:${l.precio ?? 'x'}:${i}`} p={p} linea={l} simple={simple}
            onQuitar={onQuitar} onQuitarTodas={onQuitarTodas} onSumar={onSumar} onCambiar={onCambiar} onCambiarTodas={onCambiarTodas} />
        ))}
      </ul>
    </li>
  );
}
