/**
 * TarjetaParada.tsx
 *
 * PROPÓSITO:  Tarjeta del recorrido: dónde se encuentra la pantalla en el menú,
 *             qué se hace ahí y los botones para avanzar.
 * POR QUÉ EXISTE: Flota sobre la pantalla real sin bloquearla: se puede mirar y
 *             desplazar mientras se lee.
 * DEPENDE DE: components/ui/Button.tsx, lib/recorrido.ts
 * USADO EN:   components/erp/recorrido/RecorridoErp.tsx
 */
'use client';

import { ChevronRight, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import type { ParadaRecorrido } from '@/lib/recorrido';

interface TarjetaParadaProps {
  parada: ParadaRecorrido;
  numero: number;
  total: number;
  // «Inventario» para «Existencias»; vacío si está suelta en el menú.
  grupo?: string;
  onAnterior?: () => void;
  onSiguiente: () => void;
  onCerrar: () => void;
}

export function TarjetaParada({ parada, numero, total, grupo, onAnterior, onSiguiente, onCerrar }: TarjetaParadaProps) {
  const tarjeta = useRef<HTMLElement>(null);
  // Cada parada toma el foco: se lee en voz alta y Tab cae en sus botones.
  useEffect(() => { tarjeta.current?.focus({ preventScroll: true }); }, [parada.href]);
  return (
    <section ref={tarjeta} tabIndex={-1} role="dialog" aria-label="Recorrido por el sistema"
      onKeyDown={(e) => { if (e.key === 'Escape') onCerrar(); }}
      className="fixed inset-x-3 bottom-20 z-40 flex flex-col gap-3 rounded-card bg-surface p-4 shadow-float ring-1 ring-primary/40 focus:outline-none sm:left-auto sm:w-96 lg:bottom-5 lg:right-5 print:hidden">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1 text-xs font-medium text-muted">
            Menú{grupo && <><ChevronRight size={12} aria-hidden />{grupo}</>}<ChevronRight size={12} aria-hidden /><span className="text-dark">{parada.titulo}</span>
          </p>
          <h2 className="mt-1 text-lg font-semibold leading-tight tracking-tight text-dark">{parada.titulo}</h2>
          <p className="mt-1 text-sm text-muted">{parada.texto}</p>
        </div>
        <button type="button" onClick={onCerrar} aria-label="Cerrar el recorrido"
          className="-mr-2 -mt-2 grid size-11 flex-none place-items-center rounded-tile text-muted hover:bg-track hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:size-9">
          <X size={17} aria-hidden />
        </button>
      </div>
      <div className="flex items-center gap-2">
        <span className="tabular flex-1 text-xs font-medium text-muted">{numero} de {total}</span>
        {onAnterior && <Button variant="ghost" onClick={onAnterior}>Anterior</Button>}
        <Button variant="primary" onClick={onSiguiente}>{numero === total ? 'Finalizar' : 'Siguiente'}</Button>
      </div>
    </section>
  );
}
