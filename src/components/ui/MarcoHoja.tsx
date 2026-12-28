/**
 * MarcoHoja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Marco común de las hojas: fondo oscuro, panel, Esc para
 *            cerrar y foco dentro de la ventana.
 *
 * POR QUÉ EXISTE: Hoja, el cierre de evento y el detalle de un
 *            movimiento repetían el mismo marco; así los tres se comportan
 *            igual con mouse, dedo y teclado.
 *
 * DEPENDE DE: hooks/useVentana.ts
 * USADO EN:   components/ui/Hoja.tsx, events/CloseEventModal.tsx,
 *            finance/dinero/MovementDetailSheet.tsx
 * ---------------------------------------------------------------
 */
'use client';

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useVentana } from '@/hooks/useVentana';
import { cn } from '@/lib/cn';

interface MarcoHojaProps {
  onCerrar: () => void;
  etiquetaCerrar?: string;
  // Título que nombra la ventana (id de su <h2>) o, sin título, un texto.
  tituloId?: string;
  etiqueta?: string;
  clasePanel?: string;
  centrada?: boolean;
  // En PC ocupa el alto completo a la derecha; en celular es la hoja de siempre.
  lateral?: boolean;
  // Cambia el contenido de una hoja que ya estaba abierta: no vuelve a subir.
  sinEntrada?: boolean;
  children: ReactNode;
}

export function MarcoHoja({ onCerrar, etiquetaCerrar = 'Cerrar', tituloId, etiqueta, clasePanel, centrada = false, lateral = false, sinEntrada = false, children }: MarcoHojaProps) {
  const panel = useVentana<HTMLDivElement>(onCerrar);
  // Va directo al <body>: si el padre tiene una animación con transform
  // (los pasos del asistente), un `fixed` quedaría encerrado en ese recuadro.
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className={cn('ventana-marco hoja-marco print:hidden', centrada && 'items-center justify-center p-4', lateral && 'md:items-end md:justify-start md:p-3')}>
      <button type="button" tabIndex={-1} aria-label={etiquetaCerrar} onClick={onCerrar}
        className="fixed inset-0 bg-black/50" />
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={tituloId} aria-label={etiqueta}
        className={cn(
          'hoja-panel scroll-pb-24 overflow-y-auto px-5 pb-6 outline-none md:p-6',
          centrada ? 'max-h-[85%] rounded-sheet pt-5 md:max-h-full' : 'pt-3',
          clasePanel,
          sinEntrada && 'animate-none',
          lateral && 'md:flex md:h-full md:max-h-none md:animate-desliza md:flex-col',
        )}>
        {!centrada && <div aria-hidden className="mx-auto mb-3.5 h-1 w-10 rounded-full bg-line md:hidden" />}
        {children}
      </div>
    </div>,
    document.body,
  );
}
