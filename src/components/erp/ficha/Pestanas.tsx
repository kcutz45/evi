/**
 * Pestanas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Fila de pestañas de una ficha, con flechas del teclado y aviso de que hay más a la derecha.
 *
 * POR QUÉ EXISTE: Producto y cliente se recorren igual.
 *
 * DEPENDE DE:hooks/useFocoConFlechas.ts, hooks/useDesbordeDerecho.ts, lib/cn.ts
 * USADO EN:  PestanasFicha.tsx (producto), PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useDesbordeDerecho } from '@/hooks/useDesbordeDerecho';
import { useFocoConFlechas } from '@/hooks/useFocoConFlechas';
import { cn } from '@/lib/cn';

export const idTabFicha = (p: string) => `tab-ficha-${p}`;
export const ID_PANEL_FICHA = 'panel-ficha';

interface PestanasProps<T extends string> {
  // «Secciones del cliente», para el lector de pantalla.
  etiqueta: string;
  pestanas: { valor: T; texto: string }[];
  activa: T;
  onElegir: (p: T) => void;
}

export function Pestanas<T extends string>({ etiqueta, pestanas, activa, onElegir }: PestanasProps<T>) {
  const ref = useFocoConFlechas<HTMLDivElement>({ clave: pestanas.length });
  const { hayMas, revisar } = useDesbordeDerecho(ref, pestanas.map((p) => p.valor).join('|'));
  return (
    <div className={cn('relative w-full max-w-full md:w-fit',
      hayMas && 'after:pointer-events-none after:absolute after:inset-y-1 after:right-1 after:w-8 after:rounded-r-tile after:bg-gradient-to-r after:from-transparent after:to-surface')}>
      <div ref={ref} role="tablist" aria-label={etiqueta} onScroll={revisar}
        className="sin-barra flex w-full max-w-full snap-x gap-1 overflow-x-auto rounded-card bg-surface p-1 shadow-card ring-1 ring-line md:w-fit">
        {pestanas.map(({ valor: p, texto }) => (
          <button key={p} id={idTabFicha(p)} type="button" role="tab" aria-selected={activa === p} aria-controls={ID_PANEL_FICHA}
            tabIndex={activa === p ? 0 : -1}
            onClick={(e) => { onElegir(p); e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }}
            className={cn('min-h-11 shrink-0 snap-start whitespace-nowrap rounded-tile px-3 text-sm font-medium transition-colors lg:min-h-10 lg:px-3.5',
              activa === p ? 'bg-primary-soft font-semibold text-primary dark:text-dark' : 'text-muted hover:bg-track hover:text-dark')}>
            {texto}
          </button>
        ))}
      </div>
    </div>
  );
}
