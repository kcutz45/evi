/**
 * ElegirPresentaciones.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Elegir qué presentaciones entran en un papel del combo
 *            («se pagan» o «de regalo»): buscar el producto por nombre y
 *            tocar su presentación (Docena, Bolsa…). Tocar otra vez la quita.
 *
 * POR QUÉ EXISTE: Un combo puede mezclar productos de varias empresas
 *            («golosinas de Q1»). Cualquier sabor de esa presentación
 *            entra; el cliente los escoge al vender. Solo pinta.
 *
 * DEPENDE DE: lib/comboBorrador.ts, types/catalogo.ts
 * USADO EN:   components/erp/combos/HojaEditarCombo.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Search, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { ItemBorrador } from '@/lib/comboBorrador';
import type { RolCombo } from '@/lib/comboSchemas';
import { MAX_RESULTADOS_COMBO } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Producto } from '@/types/catalogo';

interface ElegirPresentacionesProps {
  titulo: string;
  rol: RolCombo;
  productos: Producto[];
  elegidos: ItemBorrador[];
  onAlternar: (item: ItemBorrador) => void;
  // Las cantidades de esta parte del combo.
  children: ReactNode;
}

const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function coinciden(productos: Producto[], q: string): Producto[] {
  const palabras = sinTildes(q).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return [];
  return productos.filter((p) => {
    const nombre = sinTildes(`${p.nombre} ${p.marca ?? ''}`);
    return palabras.every((w) => nombre.includes(w));
  }).slice(0, MAX_RESULTADOS_COMBO);
}

// Lo ya elegido, como fichas: tocar una la quita.
function Elegidos({ items, onQuitar }: { items: ItemBorrador[]; onQuitar: (i: ItemBorrador) => void }) {
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((i) => (
        <li key={`${i.presentacionId}:${i.varianteId ?? ''}`}>
          <button type="button" onClick={() => onQuitar(i)} aria-label={`Quitar ${i.etiqueta}`}
            className="inline-flex min-h-11 items-center gap-1 rounded-full bg-primary-soft px-3 text-xs font-medium text-primary dark:text-dark lg:h-8 lg:min-h-0">
            {i.etiqueta} <X size={14} aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ElegirPresentaciones({ titulo, rol, productos, elegidos, onAlternar, children }: ElegirPresentacionesProps) {
  const [q, setQ] = useState('');
  const resultados = coinciden(productos, q);
  const mios = elegidos.filter((i) => i.rol === rol);
  const elegido = (id: string) => mios.some((i) => i.presentacionId === id && i.varianteId === null);
  return (
    <section aria-label={titulo} className="flex flex-col gap-3 rounded-card p-3.5 ring-1 ring-line">
      <h3 className="text-sm font-semibold text-dark">{titulo}</h3>
      <Elegidos items={mios} onQuitar={onAlternar} />
      <label className="flex items-center gap-2 rounded-tile bg-surface px-3 py-2 ring-1 ring-line focus-within:ring-2 focus-within:ring-primary">
        <Search size={16} className="text-muted" aria-hidden />
        <span className="sr-only">Buscar producto para {titulo.toLowerCase()}</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar producto"
          className="min-w-0 flex-1 bg-transparent text-base lg:text-sm font-normal outline-none"
          onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} />
      </label>
      {q.trim() && resultados.length === 0 && <p role="status" className="text-sm text-muted">Ningún producto coincide.</p>}
      <ul className="flex flex-col gap-1.5 empty:hidden">
        {resultados.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-1.5 rounded-tile bg-surface px-3 py-2 ring-1 ring-line">
            <span className="w-full text-sm font-semibold sm:mr-auto sm:w-auto">{p.nombre}</span>
            {p.presentaciones.map((x) => (
              <button key={x.id} type="button" aria-pressed={elegido(x.id)}
                onClick={() => onAlternar({ presentacionId: x.id, varianteId: null, rol, etiqueta: `${p.nombre} · ${x.nombre}` })}
                className={cn('min-h-11 rounded-full px-3 text-xs font-medium ring-1 transition lg:h-8 lg:min-h-0',
                  elegido(x.id) ? 'bg-primary text-white ring-primary' : 'bg-light ring-line hover:bg-primary-soft')}>
                {x.nombre}{x.precio !== null && <span className="tabular font-normal opacity-80"> · {formatCurrency(x.precio)}</span>}
              </button>
            ))}
          </li>
        ))}
      </ul>
      {children}
    </section>
  );
}
