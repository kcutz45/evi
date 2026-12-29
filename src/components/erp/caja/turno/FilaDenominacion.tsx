/**
 * FilaDenominacion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un billete o moneda del conteo de caja como renglón: cuál es,
 *            cuántos hay («−», cantidad y «+») y cuánto suman.
 *
 * POR QUÉ EXISTE: En tarjetas nadie entendía el conteo (cliente, 27-dic-2026):
 *            una tabla se lee como el papel. En PC se escribe la cantidad y
 *            Tab pasa al siguiente: por eso los botones no entran en Tab.
 *            Flechas ↑ ↓ suman o restan uno. Solo pinta.
 *
 * DEPENDE DE: lib/conteoCaja.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/caja/turno/ContadorBilletes.tsx
 * ---------------------------------------------------------------
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import { Minus, Plus } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';
import { nombreDenominacion } from '@/lib/conteoCaja';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Denominacion } from '@/types/ventas';

interface FilaDenominacionProps {
  d: Denominacion;
  piezas: number;
  subtotal: number;
  onPoner: (d: Denominacion, piezas: number) => void;
  onSumar: (d: Denominacion, cambio: number) => void;
}

const BOTON = 'grid size-11 flex-none place-items-center rounded-tile text-dark hover:bg-track disabled:opacity-30 lg:size-9';
const FLECHAS: Record<string, number> = { ArrowUp: 1, ArrowDown: -1 };

export function FilaDenominacion({ d, piezas, subtotal, onPoner, onSumar }: FilaDenominacionProps) {
  const nombre = nombreDenominacion(d);
  const hay = piezas > 0;
  const flechas = (e: KeyboardEvent<HTMLInputElement>) => {
    const cambio = FLECHAS[e.key];
    if (!cambio) return;
    e.preventDefault();
    onSumar(d, cambio);
  };
  return (
    <li className="grid grid-cols-[3.5rem_auto_minmax(0,1fr)] items-center gap-2 py-1">
      <span className="tabular text-base font-semibold text-dark">{nombre}</span>
      <div className="flex items-center gap-0.5">
        <button type="button" tabIndex={-1} aria-label={`Quitar un ${nombre}`} disabled={!hay} onClick={() => onSumar(d, -1)} className={BOTON}><Minus size={16} aria-hidden /></button>
        <input inputMode="numeric" aria-label={`Cantidad de ${nombre}`} placeholder="0" value={hay ? String(piezas) : ''}
          onChange={(e) => onPoner(d, Number(e.target.value.replace(/\D/g, '')))} onKeyDown={flechas} onFocus={(e) => e.currentTarget.select()}
          className="tabular h-11 w-16 rounded-tile bg-surface text-center text-base font-semibold text-dark ring-1 ring-line placeholder:text-muted-faint focus:outline-none focus:ring-2 focus:ring-fuerte lg:h-9" />
        <button type="button" tabIndex={-1} aria-label={`Agregar un ${nombre}`} onClick={() => onSumar(d, 1)} className={BOTON}><Plus size={16} aria-hidden /></button>
      </div>
      <span className={cn('tabular text-right text-sm', hay ? 'font-semibold text-dark' : 'text-muted-faint')}>{hay ? <CifraTabla monto={subtotal} /> : '—'}</span>
    </li>
  );
}
