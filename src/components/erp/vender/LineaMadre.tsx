/**
 * LineaMadre.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto madre dentro del ticket: nombre, cuánto
 *            lleva, subtotal y eliminar; debajo, un renglón por presentación
 *            (qué es y a cómo · cantidad · total) con selector rápido para cambiar todas las piezas (ej. Unidad ↔
 *            Docena) en 1 clic, más desglose por sabor editable.
 *
 * POR QUÉ EXISTE: Si el cajero se equivoca de presentación o de ítem
 *            (en 1 sabor o en 16 sabores), debe poder corregir toda la
 *            línea o borrarla con un clic sin desarmar pieza por pieza.
 *
 * DEPENDE DE: CabeceraLinea.tsx, AccionesLinea.tsx, CampoCantidad.tsx, lib/lineasMadre.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/TicketVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { piezasDeUna } from '@/lib/cantidadTicket';
import { enPlural } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentacion, nombreSabor, porPresentacion, totalDeLineas, type LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import { ENTRA_PASO } from '../movimiento';
import { AccionesSabor, PanelCambiarFila, type AccionesTicket } from './AccionesLinea';
import { CabeceraLinea } from './CabeceraLinea';
import { CampoCantidad } from './CampoCantidad';
import { VentanaCambiar } from './VentanaCambiar';

interface LineaMadreProps extends AccionesTicket {
  producto: ProductoMadre;
  lineas: LineaCobro[];
  // Solo cuenta en teléfono: desde tableta siempre se ve todo.
  abierta: boolean;
  onAlternar: () => void;
}

export function ControlesUnSabor({ p, linea, onQuitarTodas, onSumar, onPonerCantidad, onSinStock }: {
  p: ProductoMadre; linea: LineaCobro; onQuitarTodas: (ids: number[]) => void;
  onSumar: AccionesTicket['onSumar']; onPonerCantidad: AccionesTicket['onPonerCantidad']; onSinStock: () => void;
}) {
  const ultima = linea.piezas[linea.piezas.length - 1];
  if (!ultima) return null;
  const etiqueta = [p.nombre, p.variantes.length > 1 ? nombreSabor(p, ultima.varianteId) : '', linea.presentacion.nombre].filter(Boolean).join(', ');
  return (
    <CampoCantidad cantidad={linea.cantidad} etiqueta={etiqueta} onMenos={() => onQuitarTodas(piezasDeUna(linea))}
      // «+» en Fardos suma un fardo, aunque el fardo se haya armado con unidades sueltas.
      onMas={() => { if (!onSumar(p.productoId, ultima.varianteId, linea.presentacion.id, linea.trato)) onSinStock(); }}
      onPoner={(cantidad) => {
        const pedido = { varianteId: ultima.varianteId, presentacionId: linea.presentacion.id, cantidad };
        if (!onPonerCantidad(linea.piezas.map((x) => x.id), p.productoId, pedido)) onSinStock();
      }} />
  );
}

export function ChipsSabores({ p, factor, sabores, abierto, onElegir }: {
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

// Qué es el renglón: «Fardos» y, debajo, a cómo y cuántas trae. Al tocarlo (o el lápiz) se cambia de presentación.
function NombreFila({ linea, sabor, directo, puedeCambiar, onAbrir }: {
  linea: LineaCobro; sabor: string | null; directo: boolean; puedeCambiar: boolean; onAbrir: () => void;
}) {
  const { presentacion: pres, precio } = linea;
  const detalle = [precio === null ? '' : `${formatCurrency(precio)} cada ${pres.factor === 1 ? 'una' : 'uno'}`, pres.factor > 1 ? `contiene ${pres.factor}` : '', linea.trato === 'aparte' ? 'aparte / consumo' : ''].filter(Boolean).join(' · ');
  return (
    <button type="button" tabIndex={-1} disabled={!puedeCambiar} onClick={onAbrir}
      className={cn('flex min-w-0 flex-col items-start gap-0.5 text-left', puedeCambiar && 'group min-h-11 justify-center')}>
      {sabor && <span className="max-w-full break-words text-sm font-semibold text-dark">{sabor}</span>}
      <span className={cn('inline-flex max-w-full items-center gap-1 text-sm text-dark', sabor ? 'font-medium' : 'font-semibold', puedeCambiar && 'group-hover:underline')}>
        <span className="truncate">{directo ? '' : `${linea.cantidad} `}{enPlural(linea.cantidad, pres.nombre)}</span>
      </span>
      {detalle && <span className="tabular text-xs text-muted">{detalle}</span>}
    </button>
  );
}

function BotonLapiz({ abierto, nombre, onClick }: { abierto: boolean; nombre: string; onClick: () => void }) {
  return (
    <button type="button" tabIndex={-1} aria-expanded={abierto} aria-label={`Cambiar ${nombre}`} onClick={onClick}
      className="grid size-11 flex-none place-items-center rounded-tile text-primary ring-1 ring-line transition-colors hover:bg-track dark:text-dark lg:size-8">
      <Pencil size={15} aria-hidden />
    </button>
  );
}

function Fila({ p, linea, simple, esBajoCosto, onQuitar, onQuitarTodas, onSumar, onCambiar, onCambiarTodas, onPonerCantidad }: { p: ProductoMadre; linea: LineaCobro; simple: boolean } & Omit<LineaMadreProps, 'producto' | 'lineas' | 'abierta' | 'onAlternar' | 'onPonerPrecio'>) {
  const [panel, setPanel] = useState<'fila' | string | null>(null);
  const [sinStock, setSinStock] = useState(false);
  const sabores = Object.entries(linea.sabores).filter(([, n]) => n > 0);
  // Un solo sabor en el renglón: su cantidad se escribe ahí mismo, sin abrir nada.
  const directo = sabores.length === 1;
  const sabor = directo && p.variantes.length > 1 && sabores[0] ? nombreSabor(p, sabores[0][0]) : null;
  const alternar = (clave: 'fila' | string) => { setSinStock(false); setPanel((a) => (a === clave ? null : clave)); };
  const puedeCambiar = p.presentaciones.length > 1 || (directo && p.variantes.length > 1);
  return (
    <li className="flex flex-col gap-2 py-2">
      {/* Teléfono: qué es y su total arriba, la cantidad abajo. Más ancho: las tres columnas parejas. */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto_6rem]">
        <NombreFila linea={linea} sabor={sabor} directo={directo} puedeCambiar={puedeCambiar} onAbrir={() => alternar('fila')} />
        <span className={cn('tabular whitespace-nowrap text-right text-sm font-semibold sm:order-last', linea.precio === null ? 'text-gold-ink' : 'text-dark')}>
          {linea.precio === null ? 'Sin precio' : simple ? '' : formatCurrency(totalDeLineas([linea]))}
        </span>
        <div className="col-span-2 flex items-center justify-between gap-2 empty:hidden sm:col-span-1 sm:justify-end sm:empty:block">
          {directo && (
            <ControlesUnSabor p={p} linea={linea} onQuitarTodas={(ids) => { setSinStock(false); onQuitarTodas(ids); }}
              onSumar={onSumar} onPonerCantidad={onPonerCantidad} onSinStock={() => setSinStock(true)} />
          )}
          {puedeCambiar && <BotonLapiz abierto={panel === 'fila'} nombre={linea.presentacion.nombre} onClick={() => alternar('fila')} />}
        </div>
      </div>
      {esBajoCosto(linea) && <span className="text-xs font-medium text-gold-ink">Queda por debajo del costo.</span>}
      {sinStock && <span role="alert" className="text-xs font-medium text-gold-ink">No alcanza la existencia para esa cantidad.</span>}
      {!directo && <ChipsSabores p={p} factor={linea.presentacion.factor} sabores={sabores} abierto={panel === 'fila' ? null : panel} onElegir={alternar} />}
      {panel === 'fila' && directo && sabores[0] && (
        <VentanaCambiar p={p} linea={linea} varianteId={sabores[0][0]} onCerrar={() => setPanel(null)} onGuardar={(pedido) => onPonerCantidad(linea.piezas.map((x) => x.id), p.productoId, pedido)} />
      )}
      {panel === 'fila' && !directo && <PanelCambiarFila p={p} linea={linea} onCambiarTodas={onCambiarTodas} onQuitarTodas={onQuitarTodas} onHecho={() => setPanel(null)} />}
      {panel && panel !== 'fila' && (
        <AccionesSabor p={p} linea={linea} varianteId={panel} onQuitar={onQuitar} onQuitarTodas={onQuitarTodas}
          onSumar={onSumar} onCambiar={onCambiar} onCambiarTodas={onCambiarTodas} onPonerCantidad={onPonerCantidad} onHecho={() => setPanel(null)} />
      )}
    </li>
  );
}

export function LineaMadre({ producto: p, lineas, abierta, onAlternar, onQuitar, onQuitarTodas, onSumar, onCambiar, onCambiarTodas, onPonerCantidad, esBajoCosto }: LineaMadreProps) {
  const todasIds = lineas.flatMap((l) => l.piezas.map((x) => x.id));
  const filas = porPresentacion(lineas);
  const simple = filas.length === 1 && p.variantes.length === 1;
  return (
    <li className="border-b border-line py-1.5 md:py-3">
      <CabeceraLinea p={p} filas={filas} abierta={abierta} onAlternar={onAlternar} onEliminar={() => onQuitarTodas(todasIds)} />
      <ul className={cn('divide-y divide-line/70 md:block', abierta ? ENTRA_PASO : 'hidden')}>
        {filas.map((l, i) => (
          <Fila key={`${l.presentacion.id}:${l.precio ?? 'x'}:${i}`} p={p} linea={l} simple={simple} esBajoCosto={esBajoCosto}
            onQuitar={onQuitar} onQuitarTodas={onQuitarTodas} onSumar={onSumar} onCambiar={onCambiar} onCambiarTodas={onCambiarTodas} onPonerCantidad={onPonerCantidad} />
        ))}
      </ul>
    </li>
  );
}
