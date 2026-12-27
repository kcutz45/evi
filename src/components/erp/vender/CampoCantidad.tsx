/**
 * CampoCantidad.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «− [35] +» en el ticket: se puede escribir la cantidad.
 *
 * POR QUÉ EXISTE: Solo había «−» y «+» (prueba con cliente, 27-dic-2026).
 *            Se aplica con Enter o al salir del campo, no en cada tecla.
 *
 * DEPENDE DE: lucide-react
 * USADO EN:   LineaMadre.tsx, AccionesLinea.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';

const MINI = 'grid size-11 place-items-center rounded-tile bg-light text-dark ring-1 ring-line transition-colors hover:bg-track lg:size-8';
const MAX_DIGITOS = 4;

interface CampoCantidadProps {
  cantidad: number;
  etiqueta: string;
  onMenos: () => void;
  onMas: () => void;
  onPoner: (n: number) => void;
}

export function CampoCantidad({ cantidad, etiqueta, onMenos, onMas, onPoner }: CampoCantidadProps) {
  // null = no se está escribiendo: se ve la cantidad real del ticket.
  const [texto, setTexto] = useState<string | null>(null);
  const aplicar = () => {
    const n = Number(texto);
    setTexto(null);
    // Vacío o 0 no borra la línea: para eso está el basurero.
    if (texto !== null && n > 0 && n !== cantidad) onPoner(n);
  };
  return (
    <div className="flex items-center gap-1">
      <button type="button" tabIndex={-1} className={MINI} aria-label="Quitar uno" onClick={onMenos}><Minus size={13} aria-hidden /></button>
      <input type="text" inputMode="numeric" autoComplete="off" aria-label={`Cantidad de ${etiqueta}`} value={texto ?? String(cantidad)}
        onFocus={(e) => e.target.select()} onBlur={aplicar}
        onChange={(e) => setTexto(e.target.value.replace(/\D/g, '').slice(0, MAX_DIGITOS))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
          if (e.key === 'Escape') setTexto(null);
        }}
        className="tabular h-11 w-14 rounded-tile bg-surface text-center text-base font-semibold text-dark outline-none ring-1 ring-line-strong focus:ring-2 focus:ring-primary lg:h-8 lg:text-sm" />
      <button type="button" tabIndex={-1} className={MINI} aria-label="Sumar uno" onClick={onMas}><Plus size={13} aria-hidden /></button>
    </div>
  );
}
