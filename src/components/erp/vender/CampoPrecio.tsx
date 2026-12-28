/**
 * CampoPrecio.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El precio de un renglón: se puede escribir uno menor.
 *
 * POR QUÉ EXISTE: El cliente (28-dic-2026) cambia el precio en la misma fila. Escoger
 *            entre precio 1, 2, 3 o 4 queda para después (dueño): la escala por
 *            cantidad sigue sola.
 *
 * DEPENDE DE: lib/precioManual.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/FilaTabla.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { escribirMonto, leerMonto } from '@/lib/formatCurrency';

interface CampoPrecioProps {
  etiqueta: string;
  precio: number;
  precioLista: number;
  // null = volver al de lista.
  onPoner: (precio: number | null) => void;
  onMayor: () => void;
}

export function CampoPrecio({ etiqueta, precio, precioLista, onPoner, onMayor }: CampoPrecioProps) {
  // null = no se está escribiendo: se ve el precio que se cobra.
  const [texto, setTexto] = useState<string | null>(null);
  const aplicar = () => {
    const n = texto === null ? null : leerMonto(texto);
    setTexto(null);
    if (n === null || n === precio) return;
    if (n > precioLista) return onMayor();
    onPoner(n === precioLista ? null : n);
  };
  return (
    <div className="flex h-9 items-center rounded-tile bg-surface ring-1 ring-line focus-within:ring-2 focus-within:ring-primary">
      <span className="pl-2 text-sm text-muted" aria-hidden>Q</span>
      <input type="text" inputMode="decimal" autoComplete="off" aria-label={`Precio de ${etiqueta}`} value={texto ?? precio.toFixed(2)}
        onFocus={(e) => e.target.select()} onBlur={aplicar} onChange={(e) => setTexto(escribirMonto(e.target.value, texto ?? ''))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
          if (e.key === 'Escape') setTexto(null);
        }}
        className="tabular h-full w-full min-w-0 bg-transparent px-1.5 text-right text-sm font-semibold text-dark outline-none" />
    </div>
  );
}
