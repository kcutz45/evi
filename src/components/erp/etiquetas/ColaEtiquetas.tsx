/**
 * ColaEtiquetas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que se va a imprimir: cada código con su cantidad,
 *            el formato del papel, precio sí o no, vista previa y el
 *            botón "Imprimir".
 *
 * POR QUÉ EXISTE: Antes de gastar papel se revisa cómo queda. Solo
 *            pinta: el estado vive en hooks/useEtiquetas.ts.
 *
 * DEPENDE DE: components/erp/etiquetas/Etiqueta.tsx
 * USADO EN:   components/erp/etiquetas/Etiquetas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Printer, Tags, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { MAX_ETIQUETAS } from '@/lib/constants';
import { type FormatoEtiqueta, type ItemEtiqueta, NOMBRE_FORMATO } from '@/types/etiquetas';
import { Etiqueta } from './Etiqueta';

export interface ColaEtiquetasProps {
  cola: ItemEtiqueta[];
  formato: FormatoEtiqueta;
  conPrecio: boolean;
  total: number;
  enviando: boolean;
  onCantidad: (barcodeId: string, cantidad: number) => void;
  onQuitar: (barcodeId: string) => void;
  onFormato: (f: FormatoEtiqueta) => void;
  onConPrecio: (v: boolean) => void;
  onImprimir: () => void;
}

function Fila({ item, onCantidad, onQuitar }: { item: ItemEtiqueta } & Pick<ColaEtiquetasProps, 'onCantidad' | 'onQuitar'>) {
  const [texto, setTexto] = useState(String(item.cantidad));
  useEffect(() => setTexto(String(item.cantidad)), [item.cantidad]);
  const cambiar = (v: string) => {
    const limpio = v.replace(/\D/g, '');
    setTexto(limpio);
    const n = Number(limpio);
    if (n > 0) onCantidad(item.barcodeId, n);
  };
  return (
    <li className="flex items-center gap-2 rounded-tile bg-light px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{item.producto} · {item.presentacion}</p>
        <p className="truncate font-mono text-xs text-muted">{item.codigo}</p>
      </div>
      <input type="text" inputMode="numeric" value={texto} aria-label={`Cantidad de ${item.producto}`}
        onFocus={(e) => e.target.select()} onChange={(e) => cambiar(e.target.value)}
        onBlur={() => setTexto(String(item.cantidad))}
        className="tabular min-h-11 w-20 rounded-tile bg-surface px-2 text-center text-sm font-semibold ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-fuerte lg:h-10 lg:min-h-0" />
      <button type="button" onClick={() => onQuitar(item.barcodeId)} aria-label={`Quitar ${item.producto}`}
        className="grid size-11 flex-none place-items-center rounded-tile text-muted hover:bg-line hover:text-dark lg:size-10"><X size={18} aria-hidden /></button>
    </li>
  );
}

function Opciones({ formato, conPrecio, onFormato, onConPrecio }: Pick<ColaEtiquetasProps, 'formato' | 'conPrecio' | 'onFormato' | 'onConPrecio'>) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Formato del papel">
        {(Object.keys(NOMBRE_FORMATO) as FormatoEtiqueta[]).map((f) => (
          <button key={f} type="button" aria-pressed={formato === f} onClick={() => onFormato(f)}
            className={cn('min-h-11 rounded-tile px-3 text-xs font-medium ring-1 lg:h-10 lg:min-h-0',
              formato === f ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line hover:text-dark')}>
            {NOMBRE_FORMATO[f]}
          </button>
        ))}
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm font-medium lg:min-h-0">
        <input type="checkbox" checked={conPrecio} onChange={(e) => onConPrecio(e.target.checked)} className="h-5 w-5 accent-fuerte" />
        Mostrar precio
      </label>
    </div>
  );
}

function Vacia() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card bg-surface px-6 py-10 text-center ring-1 ring-line">
      <Tags size={28} strokeWidth={1.7} className="text-muted" aria-hidden />
      <p className="font-semibold">Todavía no hay etiquetas</p>
      <p className="max-w-xs text-sm font-normal text-muted">Agregá productos desde la lista o escaneá su código.</p>
    </div>
  );
}

export function ColaEtiquetas(props: ColaEtiquetasProps) {
  const primera = props.cola[0];
  if (!primera) return <Vacia />;
  return (
    <section className="flex flex-col gap-4 rounded-card bg-surface p-4 ring-1 ring-line" aria-label="Etiquetas por imprimir">
      <ul className="flex flex-col gap-1.5">
        {props.cola.map((it) => <Fila key={it.barcodeId} item={it} onCantidad={props.onCantidad} onQuitar={props.onQuitar} />)}
      </ul>
      <Opciones {...props} />
      <div className="flex flex-col items-center gap-2 rounded-tile bg-light p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">Así se ve</p>
        <div className="shadow-sm ring-1 ring-line"><Etiqueta item={primera} formato={props.formato} conPrecio={props.conPrecio} /></div>
      </div>
      <Button size="lg" fullWidth disabled={props.enviando || props.total > MAX_ETIQUETAS} onClick={props.onImprimir}
        icon={<Printer size={18} aria-hidden />}>
        {props.enviando ? 'Preparando…' : `Imprimir ${props.total} etiqueta${props.total === 1 ? '' : 's'}`}
      </Button>
      {props.total > MAX_ETIQUETAS && <p className="text-center text-xs font-medium text-gold-dark">Máximo {MAX_ETIQUETAS} por vez: partí la impresión.</p>}
    </section>
  );
}
