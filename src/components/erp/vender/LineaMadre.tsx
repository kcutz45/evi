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
 * DEPENDE DE: AccionesLinea.tsx, CampoCantidad.tsx, lib/lineasMadre.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/TicketVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronDown, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { enPlural } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { textoAgrupado } from '@/lib/cobroPrevisto';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentacion, nombreSabor, porPresentacion, totalDeLineas, type LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import { presentacionDe } from '@/lib/ticketMadre';
import { AccionesSabor, PanelCambiarFila, type AccionesTicket } from './AccionesLinea';
import { CampoCantidad } from './CampoCantidad';

interface LineaMadreProps extends AccionesTicket {
  producto: ProductoMadre;
  lineas: LineaCobro[];
}

function ControlesUnSabor({ p, linea, onQuitar, onSumar, onPonerCantidad, onSinStock }: {
  p: ProductoMadre; linea: LineaCobro; onQuitar: (id: number) => void;
  onSumar: AccionesTicket['onSumar']; onPonerCantidad: AccionesTicket['onPonerCantidad']; onSinStock: () => void;
}) {
  const ultima = linea.piezas[linea.piezas.length - 1];
  if (!ultima) return null;
  const etiqueta = [p.nombre, p.variantes.length > 1 ? nombreSabor(p, ultima.varianteId) : '', linea.presentacion.nombre].filter(Boolean).join(', ');
  const pres = presentacionDe(p, ultima.presentacionId)?.id ?? linea.presentacion.id;
  return (
    <CampoCantidad cantidad={linea.cantidad} etiqueta={etiqueta} onMenos={() => onQuitar(ultima.id)}
      onMas={() => { if (!onSumar(p.productoId, ultima.varianteId, pres)) onSinStock(); }}
      onPoner={(cantidad) => {
        const pedido = { varianteId: ultima.varianteId, presentacionId: linea.presentacion.id, cantidad };
        if (!onPonerCantidad(linea.piezas.map((x) => x.id), p.productoId, pedido)) onSinStock();
      }} />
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

// Qué es el renglón («Gordamil · Blísteres a Q15.00»); al tocarlo se cambia de presentación.
function NombreFila({ linea, sabor, directo, puedeCambiarPres, onAbrir }: {
  linea: LineaCobro; sabor: string | null; directo: boolean; puedeCambiarPres: boolean; onAbrir: () => void;
}) {
  return (
    <button type="button" tabIndex={-1} disabled={!puedeCambiarPres} onClick={onAbrir}
      className={cn('flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-left lg:min-h-0',
        // En teléfono el nombre va arriba, completo, y la cantidad con su total abajo.
        directo && 'order-first basis-full sm:order-none sm:basis-0', (puedeCambiarPres || !directo) && 'min-h-11', puedeCambiarPres && 'group')}>
      {sabor && <span className="min-w-0 break-words text-sm font-semibold text-dark">{sabor}</span>}
      <span className={cn('tabular inline-flex max-w-full items-center gap-1 text-sm font-medium text-dark',
        puedeCambiarPres && 'rounded-tile bg-light px-2 py-0.5 ring-1 ring-line transition-colors group-hover:bg-track')}>
        <span className="truncate">{directo ? '' : `${linea.cantidad} `}{enPlural(linea.cantidad, linea.presentacion.nombre)}</span>
        {puedeCambiarPres && <ChevronDown size={13} className="shrink-0 text-muted" aria-hidden />}
      </span>
      <span className="tabular whitespace-nowrap text-xs font-normal text-muted">{linea.precio === null ? '' : `a ${formatCurrency(linea.precio)}`}</span>
    </button>
  );
}

function Fila({ p, linea, simple, onQuitar, onQuitarTodas, onSumar, onCambiar, onCambiarTodas, onPonerCantidad }: { p: ProductoMadre; linea: LineaCobro; simple: boolean } & Omit<LineaMadreProps, 'producto' | 'lineas'>) {
  const [panel, setPanel] = useState<'fila' | string | null>(null);
  const [sinStock, setSinStock] = useState(false);
  const sabores = Object.entries(linea.sabores).filter(([, n]) => n > 0);
  // Un solo sabor en el renglón: su cantidad se escribe ahí mismo, sin abrir nada.
  const directo = sabores.length === 1;
  const sabor = directo && p.variantes.length > 1 && sabores[0] ? nombreSabor(p, sabores[0][0]) : null;
  const alternar = (clave: 'fila' | string) => { setSinStock(false); setPanel((a) => (a === clave ? null : clave)); };
  const puedeCambiarPres = p.presentaciones.length > 1;
  return (
    <li className="flex flex-col gap-2 py-2">
      <div className="flex flex-wrap items-center gap-2">
        {directo && (
          <ControlesUnSabor p={p} linea={linea} onQuitar={(id) => { setSinStock(false); onQuitar(id); }}
            onSumar={onSumar} onPonerCantidad={onPonerCantidad} onSinStock={() => setSinStock(true)} />
        )}
        <NombreFila linea={linea} sabor={sabor} directo={directo} puedeCambiarPres={puedeCambiarPres} onAbrir={() => alternar('fila')} />
        {(!simple || linea.precio === null) && (
          <span className={cn('tabular ml-auto shrink-0 whitespace-nowrap text-sm font-semibold', linea.precio === null ? 'text-gold-ink' : 'text-dark')}>
            {linea.precio === null ? 'Sin precio' : formatCurrency(totalDeLineas([linea]))}
          </span>
        )}
      </div>
      {sinStock && <span role="alert" className="text-xs font-medium text-gold-ink">No alcanza la existencia para esa cantidad.</span>}
      {!directo && <ChipsSabores p={p} factor={linea.presentacion.factor} sabores={sabores} abierto={panel === 'fila' ? null : panel} onElegir={alternar} />}
      {panel === 'fila' && <PanelCambiarFila p={p} linea={linea} onCambiarTodas={onCambiarTodas} onQuitarTodas={onQuitarTodas} onHecho={() => setPanel(null)} />}
      {panel && panel !== 'fila' && (
        <AccionesSabor p={p} linea={linea} varianteId={panel} onQuitar={onQuitar} onQuitarTodas={onQuitarTodas}
          onSumar={onSumar} onCambiar={onCambiar} onCambiarTodas={onCambiarTodas} onPonerCantidad={onPonerCantidad} onHecho={() => setPanel(null)} />
      )}
    </li>
  );
}

export function LineaMadre({ producto: p, lineas, onQuitar, onQuitarTodas, onSumar, onCambiar, onCambiarTodas, onPonerCantidad }: LineaMadreProps) {
  const todasIds = lineas.flatMap((l) => l.piezas.map((x) => x.id));
  const filas = porPresentacion(lineas);
  const agrupado = textoAgrupado(filas);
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
      {agrupado && <p className="pt-2 text-xs font-medium text-mint-dark">{agrupado}</p>}
      <ul className="divide-y divide-line/70">
        {filas.map((l, i) => (
          <Fila key={`${l.presentacion.id}:${l.precio ?? 'x'}:${i}`} p={p} linea={l} simple={simple}
            onQuitar={onQuitar} onQuitarTodas={onQuitarTodas} onSumar={onSumar} onCambiar={onCambiar} onCambiarTodas={onCambiarTodas} onPonerCantidad={onPonerCantidad} />
        ))}
      </ul>
    </li>
  );
}
