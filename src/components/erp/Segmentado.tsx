/**
 * Segmentado.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Elegir una opción entre pocas con un toque: botones pegados
 *            en una franja ("Factura | Recibo(s) | Nada").
 *
 * POR QUÉ EXISTE: Registrar compra y pagar tienen varias de estas
 *            preguntas cortas; mismo control en todas para no pensar.
 *
 * USADO EN:   components/erp/compras/compra/*, components/erp/compras/CamposPago.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { cn } from '@/lib/cn';

interface Opcion<T extends string> {
  valor: T;
  texto: string;
}

interface SegmentadoProps<T extends string> {
  etiqueta: string;
  opciones: Opcion<T>[];
  valor: T;
  onCambiar: (v: T) => void;
}

export function Segmentado<T extends string>({ etiqueta, opciones, valor, onCambiar }: SegmentadoProps<T>) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className="inline-flex w-full flex-wrap gap-1 rounded-tile bg-light p-1 ring-1 ring-line sm:w-auto">
      {opciones.map((o) => (
        <button key={o.valor} type="button" role="radio" aria-checked={valor === o.valor} onClick={() => onCambiar(o.valor)}
          className={cn('h-10 flex-1 rounded-tile px-4 text-sm font-extrabold transition sm:flex-none',
            valor === o.valor ? 'bg-fuerte text-fuerte-ink' : 'text-muted hover:text-dark')}>
          {o.texto}
        </button>
      ))}
    </div>
  );
}
