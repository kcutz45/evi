/**
 * BarraAccionesPaso.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pie fijo de un asistente: "Atrás" a la izquierda y la
 *            acción principal a la derecha, que dice a dónde va
 *            ("Seguir a precios", "Crear producto"). Mientras guarda,
 *            el botón gira y se deshabilita; nada más se bloquea.
 *
 * POR QUÉ EXISTE: docs/ERP_DISENO.md (Transom y Keel).
 *
 * USADO EN:   components/erp/productos/AsistenteProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

interface BarraAccionesPasoProps {
  textoSeguir: string;
  puedeVolver: boolean;
  enviando?: boolean;
  nota?: string;
  onAtras: () => void;
  onSeguir: () => void;
  // Otra forma de terminar en el último paso (ej. «Guardar y crear otro»).
  secundario?: { texto: string; onClick: () => void };
}

export function BarraAccionesPaso({ textoSeguir, puedeVolver, enviando = false, nota, onAtras, onSeguir, secundario }: BarraAccionesPasoProps) {
  return (
    <div className="sticky -bottom-5 -mx-5 lg:-bottom-8 mt-2 flex items-center gap-3 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
      {nota && <p className="hidden flex-1 text-xs font-normal text-muted md:block">{nota}</p>}
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        <button type="button" onClick={onAtras} disabled={!puedeVolver || enviando}
          className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-tile bg-surface px-4 text-sm font-medium text-dark ring-1 ring-line transition-colors hover:bg-track disabled:opacity-40 lg:h-10 lg:min-h-0">
          <ArrowLeft size={15} aria-hidden /> Atrás
        </button>
        {secundario && (
          <button type="button" onClick={secundario.onClick} disabled={enviando}
            className="inline-flex min-h-11 items-center whitespace-nowrap rounded-tile bg-surface px-4 text-sm font-medium text-dark ring-1 ring-line transition-colors hover:bg-track disabled:cursor-wait disabled:opacity-60 lg:h-10 lg:min-h-0">
            {secundario.texto}
          </button>
        )}
        <button type="button" onClick={onSeguir} disabled={enviando} aria-busy={enviando}
          className={cn('inline-flex min-h-11 min-w-[8rem] items-center justify-center gap-1.5 rounded-tile bg-fuerte px-3.5 py-2 text-center text-sm font-medium leading-tight text-fuerte-ink shadow-card transition-colors lg:h-10 lg:min-h-0 md:min-w-[9rem] md:px-5 md:py-0',
            'hover:bg-fuerte-soft disabled:cursor-wait')}>
          {enviando ? <Loader2 size={17} className="motion-safe:animate-spin" aria-label="Guardando" /> : <>{textoSeguir} <ArrowRight size={15} aria-hidden /></>}
        </button>
      </div>
    </div>
  );
}
