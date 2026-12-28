/**
 * CampoCantidad.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «− [35] +» en el ticket: se puede escribir la cantidad.
 *
 * POR QUÉ EXISTE: Solo había «−» y «+» (prueba con cliente, 27-dic-2026).
 *            Se aplica con Enter o al salir del campo, no en cada tecla. Dentro
 *            de una ventana (enVivo) cuenta al escribir y Enter la guarda.
 *
 * DEPENDE DE: lucide-react
 * USADO EN:   LineaMadre.tsx, AccionesLinea.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';

const MINI = 'grid size-11 place-items-center flex-none rounded-tile text-dark transition-colors hover:bg-track lg:size-9';
const MAX_DIGITOS = 4;

interface CampoCantidadProps {
  cantidad: number;
  etiqueta: string;
  onMenos: () => void;
  onMas: () => void;
  onPoner: (n: number) => void;
  enVivo?: boolean;
}

export function CampoCantidad({ cantidad, etiqueta, onMenos, onMas, onPoner, enVivo = false }: CampoCantidadProps) {
  // null = no se está escribiendo: se ve la cantidad real del ticket.
  const [texto, setTexto] = useState<string | null>(null);
  const aplicar = () => {
    const n = Number(texto);
    setTexto(null);
    // Vacío o 0 no borra la línea: para eso está el basurero.
    if (texto !== null && n > 0 && n !== cantidad) onPoner(n);
  };
  const escribir = (crudo: string) => {
    const t = crudo.replace(/\D/g, '').slice(0, MAX_DIGITOS);
    setTexto(t);
    if (enVivo && Number(t) > 0) onPoner(Number(t));
  };
  return (
    <div className="flex w-fit items-center rounded-tile bg-surface ring-1 ring-line focus-within:ring-2 focus-within:ring-primary">
      <button type="button" tabIndex={-1} className={MINI} aria-label="Quitar uno" onClick={onMenos}><Minus size={13} aria-hidden /></button>
      <input type="text" inputMode="numeric" autoComplete="off" aria-label={`Cantidad de ${etiqueta}`} value={texto ?? String(cantidad)}
        onFocus={(e) => e.target.select()} onBlur={aplicar}
        onChange={(e) => escribir(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !enVivo) { e.preventDefault(); e.currentTarget.blur(); }
          if (e.key === 'Escape') setTexto(null);
        }}
        className="tabular h-11 w-12 min-w-0 bg-transparent text-center text-base font-semibold text-dark outline-none lg:h-9 lg:text-sm" />
      <button type="button" tabIndex={-1} className={MINI} aria-label="Sumar uno" onClick={onMas}><Plus size={13} aria-hidden /></button>
    </div>
  );
}
