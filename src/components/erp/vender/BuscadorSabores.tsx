/**
 * BuscadorSabores.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Buscador de sabores amplio y de alto contraste (claro y
 *            oscuro) compartido entre HojaProducto y HojaVenderCombo.
 *
 * POR QUÉ EXISTE: Un filtro chico y tenue se pierde en modo oscuro.
 *            Aquí ocupa todo el ancho arriba de los sabores, con borde
 *            visible (ring-fuerte/25), Enter salta al primer resultado y
 *            botón × para limpiar al instante.
 *
 * DEPENDE DE: lib/cn.ts
 * USADO EN:   components/erp/vender/HojaProducto.tsx,
 *             components/erp/vender/HojaVenderCombo.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Search, X } from 'lucide-react';
import type { KeyboardEvent } from 'react';

interface BuscadorSaboresProps {
  valor: string;
  etiqueta: string;
  placeholder?: string;
  hayResultados: boolean;
  onCambiar: (t: string) => void;
  onEnterResultado: () => void;
}

export function BuscadorSabores({
  valor, etiqueta, placeholder = 'Busque o filtre un sabor (ej. «bbq», «fresa» o «maní»)…',
  hayResultados, onCambiar, onEnterResultado,
}: BuscadorSaboresProps) {
  const alTeclear = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && valor.trim() && hayResultados) {
      e.preventDefault();
      onEnterResultado();
    } else if (e.key === 'Escape' && valor) {
      e.stopPropagation();
      onCambiar('');
    }
  };

  return (
    <label className="flex h-11 w-full items-center gap-2.5 rounded-tile bg-light px-3.5 ring-1 ring-fuerte/25 transition-shadow hover:ring-fuerte/45 focus-within:ring-2 focus-within:ring-fuerte">
      <Search size={17} strokeWidth={2} className="flex-none text-dark/70" aria-hidden />
      <input value={valor} onChange={(e) => onCambiar(e.target.value)} onFocus={(e) => e.target.select()}
        onKeyDown={alTeclear} placeholder={placeholder} aria-label={etiqueta} autoComplete="off"
        className="min-w-0 flex-1 bg-transparent text-sm font-normal text-dark outline-none placeholder:text-muted" />
      {valor && (
        <button type="button" tabIndex={-1} aria-label="Limpiar filtro de sabor" onClick={() => onCambiar('')}
          className="grid size-6 flex-none place-items-center rounded text-muted transition-colors hover:bg-track hover:text-dark">
          <X size={14} aria-hidden />
        </button>
      )}
    </label>
  );
}
