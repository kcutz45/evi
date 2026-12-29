/**
 * MenuFilaFactura.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Menú desplegable «⋯» de cada fila del Historial
 *            con las acciones secundarias (ver la deuda, anotar número y anular).
 *
 * POR QUÉ EXISTE: En ronda 15 el botón «Anular» se repetía en todas las
 *            filas y metía ruido visual. Abre hacia arriba si la fila está
 *            cerca del borde inferior del viewport para no quedar oculto.
 *
 * DEPENDE DE: lib/cn.ts, lucide-react, react
 * USADO EN:   components/erp/compras/FilaFactura.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Ban, FilePenLine, HandCoins, MoreHorizontal } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { cn } from '@/lib/cn';

interface MenuFilaFacturaProps {
  etiqueta: string;
  puedeAnotar: boolean;
  puedeAnular: boolean;
  onAnotar: () => void;
  onAnular: () => void;
  onVerDeuda?: () => void;
}

const ITEM = 'flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm font-medium transition-colors lg:min-h-9';
const MARGEN_INFERIOR_MENU = 120;

function useCierreExterno(abierto: boolean, ref: RefObject<HTMLDivElement>, cerrar: () => void) {
  useEffect(() => {
    if (!abierto) return;
    const alClicFuera = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) cerrar();
    };
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
    };
    document.addEventListener('mousedown', alClicFuera);
    document.addEventListener('keydown', alTecla);
    return () => {
      document.removeEventListener('mousedown', alClicFuera);
      document.removeEventListener('keydown', alTecla);
    };
  }, [abierto, ref, cerrar]);
}

function PanelOpciones({ arriba, puedeAnotar, puedeAnular, onElegir, onAnotar, onAnular, onVerDeuda }: {
  arriba: boolean; puedeAnotar: boolean; puedeAnular: boolean; onElegir: (fn: () => void) => void; onAnotar: () => void; onAnular: () => void; onVerDeuda?: () => void;
}) {
  const posicion = arriba ? 'bottom-full mb-1' : 'top-full mt-1';
  return (
    <div role="menu" className={cn('absolute right-0 z-50 min-w-[11rem] overflow-hidden rounded-tile bg-surface py-1 shadow-card ring-1 ring-line', posicion)}>
      {onVerDeuda && (
        <button type="button" role="menuitem" onClick={() => onElegir(onVerDeuda)} className={`${ITEM} text-dark hover:bg-light`}>
          <HandCoins size={15} className="flex-none text-muted" aria-hidden /> Ver saldo por pagar
        </button>
      )}
      {puedeAnotar && (
        <button type="button" role="menuitem" onClick={() => onElegir(onAnotar)} className={`${ITEM} text-dark hover:bg-light`}>
          <FilePenLine size={15} className="flex-none text-muted" aria-hidden /> Registrar número
        </button>
      )}
      {puedeAnular && (
        <button type="button" role="menuitem" onClick={() => onElegir(onAnular)} className={`${ITEM} text-gold-ink hover:bg-gold-soft`}>
          <Ban size={15} className="flex-none" aria-hidden /> Anular compra
        </button>
      )}
    </div>
  );
}

export function MenuFilaFactura({ etiqueta, puedeAnotar, puedeAnular, onAnotar, onAnular, onVerDeuda }: MenuFilaFacturaProps) {
  const [abierto, setAbierto] = useState(false);
  const [arriba, setArriba] = useState(false);
  const contRef = useRef<HTMLDivElement>(null);
  const cerrar = useCallback(() => setAbierto(false), []);
  useCierreExterno(abierto, contRef, cerrar);
  if (!puedeAnotar && !puedeAnular && !onVerDeuda) return null;
  const alternar = () => {
    if (!abierto && contRef.current) {
      setArriba(window.innerHeight - contRef.current.getBoundingClientRect().bottom < MARGEN_INFERIOR_MENU);
    }
    setAbierto((v) => !v);
  };
  const elegir = (fn: () => void) => { setAbierto(false); fn(); };
  return (
    <div ref={contRef} className="relative flex-none">
      <button type="button" aria-haspopup="menu" aria-expanded={abierto} aria-label={`Más acciones para ${etiqueta}`}
        onClick={alternar}
        className="grid size-11 place-items-center rounded-tile text-muted transition-colors hover:bg-light hover:text-dark lg:size-8">
        <MoreHorizontal size={18} aria-hidden />
      </button>
      {abierto && <PanelOpciones arriba={arriba} puedeAnotar={puedeAnotar} puedeAnular={puedeAnular} onElegir={elegir} onAnotar={onAnotar} onAnular={onAnular} onVerDeuda={onVerDeuda} />}
    </div>
  );
}
