/**
 * TarjetaDenominacion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un billete o moneda del conteo de caja como tarjeta: se
 *            toca la tarjeta para sumar uno; abajo, «−», la cantidad
 *            (se escribe) y «+».
 *
 * POR QUÉ EXISTE: Pedido del dueño (diciembre 2026): en celular se cuenta
 *            tocando el billete; en PC se escribe la cantidad y se pasa
 *            al siguiente con Tab. Por eso solo el campo entra en el
 *            orden de Tab (la tarjeta y los botones se usan con el dedo
 *            o el ratón). Flechas ↑ ↓ en el campo suman o restan uno.
 *            Solo pinta.
 *
 * DEPENDE DE: lib/conteoCaja.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/caja/turno/ContadorBilletes.tsx
 * ---------------------------------------------------------------
 */
import { Minus, Plus } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';
import { nombreDenominacion } from '@/lib/conteoCaja';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Denominacion } from '@/types/ventas';

interface TarjetaDenominacionProps {
  d: Denominacion;
  piezas: number;
  subtotal: number;
  onPoner: (d: Denominacion, piezas: number) => void;
  onSumar: (d: Denominacion, cambio: number) => void;
}

const BOTON = 'grid size-11 flex-none lg:size-8 place-items-center rounded-[8px] bg-light text-dark ring-1 ring-line transition-colors hover:bg-track disabled:opacity-30';
const FLECHAS: Record<string, number> = { ArrowUp: 1, ArrowDown: -1 };

export function TarjetaDenominacion({ d, piezas, subtotal, onPoner, onSumar }: TarjetaDenominacionProps) {
  const nombre = nombreDenominacion(d);
  const hay = piezas > 0;
  const flechas = (e: KeyboardEvent<HTMLInputElement>) => {
    const cambio = FLECHAS[e.key];
    if (!cambio) return;
    e.preventDefault();
    onSumar(d, cambio);
  };
  return (
    <li className={cn('flex flex-col overflow-hidden rounded-tile transition-colors', hay ? 'bg-surface shadow-card ring-2 ring-fuerte' : 'bg-light ring-1 ring-line')}>
      <button type="button" tabIndex={-1} onClick={() => onSumar(d, 1)} aria-label={`Sumar un ${nombre}`}
        className="flex items-baseline justify-between gap-2 px-3 pb-1.5 pt-2.5 text-left transition-colors hover:bg-track">
        <span className="tabular text-base font-semibold tracking-tight text-dark">{nombre}</span>
        <span className="tabular text-xs font-medium text-muted">{hay ? formatCurrency(subtotal) : 'Tocar +1'}</span>
      </button>
      <div className="flex items-center gap-1.5 border-t border-line px-2 py-1.5">
        <button type="button" tabIndex={-1} aria-label={`Quitar un ${nombre}`} disabled={!hay} onClick={() => onSumar(d, -1)} className={BOTON}>
          <Minus size={14} aria-hidden />
        </button>
        <input inputMode="numeric" aria-label={`Cuántos de ${nombre}`} placeholder="0" value={hay ? String(piezas) : ''}
          onChange={(e) => onPoner(d, Number(e.target.value.replace(/\D/g, '')))} onKeyDown={flechas}
          onFocus={(e) => e.currentTarget.select()}
          className="tabular h-11 min-w-0 flex-1 lg:h-8 rounded-[8px] bg-surface text-center text-base lg:text-sm font-semibold text-dark ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-fuerte" />
        <button type="button" tabIndex={-1} aria-label={`Sumar un ${nombre}`} onClick={() => onSumar(d, 1)} className={BOTON}>
          <Plus size={14} aria-hidden />
        </button>
      </div>
    </li>
  );
}
