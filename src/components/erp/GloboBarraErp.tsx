/**
 * GloboBarraErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Globo descriptivo instantáneo al acercar el cursor o enfocar
 *            un ícono de la barra lateral compacta (nombre, descripción y atajo).
 *
 * POR QUÉ EXISTE: El `title` nativo tarda en aparecer y no muestra qué hace
 *            cada módulo. Renderiza en portal para evitar el recorte de overflow
 *            y posiciona con variable CSS (--barra-tip-y) sin `style` inline.
 *
 * DEPENDE DE: react, react-dom, styles/globals.css (.tooltip-barra)
 * USADO EN:   BarraErp.tsx, EntradaBarraErp.tsx, AccionesBarraErp.tsx, BotonTemaErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';

export interface DatoGlobo {
  titulo: string;
  descripcion?: string;
  atajo?: string;
}

export interface GloboActivo extends DatoGlobo {
  y: number;
}

export interface EventosGlobo {
  onMouseEnter: (e: MouseEvent<HTMLElement>) => void;
  onMouseLeave: () => void;
  onFocus: (e: FocusEvent<HTMLElement>) => void;
  onBlur: () => void;
}

export type VinculadorGlobo = (dato: DatoGlobo) => EventosGlobo;

export function useGloboBarra(activo: boolean) {
  const [globo, setGlobo] = useState<GloboActivo | null>(null);

  useEffect(() => {
    if (!activo) setGlobo(null);
  }, [activo]);

  const mostrar = useCallback((dato: DatoGlobo, el: HTMLElement) => {
    if (!activo) return;
    const r = el.getBoundingClientRect();
    setGlobo({ ...dato, y: Math.round(r.top + r.height / 2) });
  }, [activo]);

  const ocultar = useCallback(() => setGlobo(null), []);

  const vincular = useCallback<VinculadorGlobo>((dato) => ({
    onMouseEnter: (e) => mostrar(dato, e.currentTarget),
    onMouseLeave: ocultar,
    onFocus: (e) => mostrar(dato, e.currentTarget),
    onBlur: ocultar,
  }), [mostrar, ocultar]);

  return { globo: activo ? globo : null, ocultar, vincular };
}

export function GloboBarraErp({ globo }: { globo: GloboActivo | null }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (globo && ref.current) {
      ref.current.style.setProperty('--barra-tip-y', `${globo.y}px`);
    }
  }, [globo]);

  if (!globo || typeof document === 'undefined') return null;

  return createPortal(
    // Externo centra con translateY(-50%); interno anima escala sin pisar el transform.
    <div ref={ref} role="tooltip" className="tooltip-barra pointer-events-none fixed left-[4.75rem] z-50">
      <div className="max-w-[14.5rem] rounded-tile bg-surface px-3 py-2 shadow-float ring-1 ring-line motion-safe:animate-crece">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold leading-tight text-dark">{globo.titulo}</span>
          {globo.atajo && (
            <kbd className="flex-none rounded bg-light px-1.5 py-0.5 text-[11px] font-medium text-muted ring-1 ring-line">
              {globo.atajo}
            </kbd>
          )}
        </div>
        {globo.descripcion && <p className="mt-0.5 text-xs leading-snug text-muted">{globo.descripcion}</p>}
      </div>
    </div>,
    document.body,
  );
}
