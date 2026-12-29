/**
 * AccionesLinea.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que se abre bajo una línea del ticket: cambiar la cantidad
 *            de una variante, pasarla a otra presentación o quitarla.
 *
 * POR QUÉ EXISTE: Separado de LineaMadre.tsx para que cada archivo haga
 *            una sola cosa.
 *
 * DEPENDE DE: CampoCantidad.tsx, lib/lineasMadre.ts, lib/ticketMadre.ts
 * USADO EN:   LineaMadre.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRightLeft, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { nombreSabor, type LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import type { PrecioAMano } from '@/lib/precioManual';
import type { Pedido, Trato } from '@/lib/ticketMadre';
import { CampoCantidad } from './CampoCantidad';

// Las que devuelven boolean: false = no alcanza la existencia.
export interface AccionesTicket {
  onQuitar: (piezaId: number) => void;
  onQuitarTodas: (ids: number[]) => void;
  onSumar: (productoId: string, varianteId: string, presentacionId: string, trato: Trato | null) => boolean;
  onCambiar: (piezaId: number, presentacionId: string) => boolean;
  onCambiarTodas: (ids: number[], presentacionId: string) => boolean;
  onPonerCantidad: (ids: number[], productoId: string, pedido: Pedido) => boolean;
  // Claves de lib/precioManual.ts; null = volver al precio de lista.
  onPonerPrecio: (productoId: string, claves: string[], precio: PrecioAMano | null) => void;
  // Se cobra por debajo de lo que costó: no se puede vender.
  esBajoCosto: (l: LineaCobro) => boolean;
}

const ACCION = 'inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface px-3.5 text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track lg:h-8 lg:min-h-0 lg:px-3';

export function AccionesSabor({ p, linea, varianteId, onQuitar, onQuitarTodas, onSumar, onCambiar, onCambiarTodas, onPonerCantidad, onHecho }: {
  p: ProductoMadre; linea: LineaCobro; varianteId: string;
  onQuitar: (id: number) => void; onQuitarTodas: (ids: number[]) => void;
  onSumar: AccionesTicket['onSumar']; onCambiar: AccionesTicket['onCambiar'];
  onCambiarTodas: AccionesTicket['onCambiarTodas']; onPonerCantidad: AccionesTicket['onPonerCantidad']; onHecho: () => void;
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
      <CampoCantidad cantidad={suyas.length} etiqueta={nombreSabor(p, varianteId)}
        onMenos={() => { setNoAlcanza(false); onQuitar(pieza.id); if (suyas.length <= 1) onHecho(); }}
        onMas={() => setNoAlcanza(!onSumar(p.productoId, varianteId, pieza.presentacionId, pieza.trato))}
        onPoner={(cantidad) => setNoAlcanza(!onPonerCantidad(ids, p.productoId, { varianteId, presentacionId: pieza.presentacionId, cantidad }))} />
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

export function PanelCambiarFila({ p, linea, onCambiarTodas, onQuitarTodas, onHecho }: {
  p: ProductoMadre; linea: LineaCobro;
  onCambiarTodas: AccionesTicket['onCambiarTodas']; onQuitarTodas: (ids: number[]) => void; onHecho: () => void;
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
