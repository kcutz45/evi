/**
 * Segmentado.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Elegir una opción entre pocas con un toque: botones pegados
 *            en una franja ("Factura | Recibo(s) | Nada").
 *
 * POR QUÉ EXISTE: Registrar compra y pagar tienen varias de estas
 *            preguntas cortas; mismo control en todas para no pensar.
 *
 * USADO EN:   components/erp/compras/compra/*, components/erp/compras/CamposPago.tsx, components/erp/clientes/PantallaClientes.tsx
 * ---------------------------------------------------------------
 */
'use client';

import type { KeyboardEvent } from 'react';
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

const ANTERIOR = ['ArrowLeft', 'ArrowUp'];
const SIGUIENTE = ['ArrowRight', 'ArrowDown'];

export function Segmentado<T extends string>({ etiqueta, opciones, valor, onCambiar }: SegmentadoProps<T>) {
  // Como un grupo de radios: las flechas eligen la anterior o la siguiente (dando la vuelta)
  // y Tab entra solo a la elegida.
  const alTeclear = (e: KeyboardEvent<HTMLDivElement>) => {
    const paso = ANTERIOR.includes(e.key) ? -1 : SIGUIENTE.includes(e.key) ? 1 : 0;
    if (!paso || opciones.length === 0) return;
    e.preventDefault();
    const actual = Math.max(0, opciones.findIndex((o) => o.valor === valor));
    const i = (actual + paso + opciones.length) % opciones.length;
    const siguiente = opciones[i];
    if (siguiente) onCambiar(siguiente.valor);
    (e.currentTarget.children[i] as HTMLElement | undefined)?.focus();
  };
  const hayElegida = opciones.some((o) => o.valor === valor);
  return (
    <div role="radiogroup" aria-label={etiqueta} onKeyDown={alTeclear} className="inline-flex w-full flex-wrap gap-1 rounded-tile bg-track p-1 ring-1 ring-line sm:w-auto sm:self-start">
      {opciones.map((o, i) => (
        <button key={o.valor} type="button" role="radio" aria-checked={valor === o.valor} onClick={() => onCambiar(o.valor)}
          tabIndex={valor === o.valor || (!hayElegida && i === 0) ? 0 : -1}
          className={cn('min-h-11 min-w-0 max-w-full flex-1 truncate whitespace-nowrap rounded-[8px] px-2.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-9 lg:min-h-0 lg:flex-none lg:px-3.5 lg:text-sm',
            valor === o.valor ? 'bg-surface font-medium text-dark shadow-card ring-1 ring-line' : 'font-normal text-muted hover:text-dark')}>
          {o.texto}
        </button>
      ))}
    </div>
  );
}
