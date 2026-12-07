/**
 * SaboresProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los sabores de un producto en su ficha, y agregar varios
 *            de una vez («Nachbx, QSF Chil, Chich BBQ»).
 *
 * POR QUÉ EXISTE: Un producto madre (un precio, muchos sabores) se arma
 *            así: se crea el producto y aquí se le ponen los sabores.
 *            Cada sabor lleva su existencia; en /vender y en los combos
 *            se elige el sabor, y el precio es el mismo.
 *
 * DEPENDE DE: lib/sabores.ts (reglas en el hook), types/catalogo.ts
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Candy } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import type { Producto } from '@/types/catalogo';

interface SaboresProductoProps {
  producto: Producto;
  puedeEditar: boolean;
  onAgregar: (texto: string) => Promise<void>;
}

function Agregar({ onAgregar }: Pick<SaboresProductoProps, 'onAgregar'>) {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await onAgregar(texto);
      setTexto('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo.');
    } finally {
      setEnviando(false);
    }
  };
  return (
    <form onSubmit={(e) => void enviar(e)} className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nachbx, QSF Chil, Chich BBQ…" aria-label="Sabores nuevos, separados por coma"
          className="h-10 min-w-0 flex-1 rounded-tile bg-surface px-3 text-sm font-medium ring-1 ring-line focus:outline-none focus:ring-primary" />
        <button type="submit" disabled={enviando} className="h-10 rounded-tile bg-fuerte px-3 text-xs font-medium text-fuerte-ink hover:bg-fuerte-soft disabled:opacity-60">
          {enviando ? 'Agregando…' : 'Agregar'}
        </button>
      </div>
      {error && <p role="alert" className="text-xs font-medium text-gold-ink">{error}</p>}
    </form>
  );
}

export function SaboresProducto({ producto, puedeEditar, onAgregar }: SaboresProductoProps) {
  const varios = producto.sabores.length > 1;
  if (!varios && !puedeEditar) return null;
  return (
    <section className="flex flex-col gap-3 rounded-card bg-surface p-4 ring-1 ring-line">
      <header className="flex items-center gap-2">
        <Candy size={18} className="text-primary" aria-hidden />
        <h2 className="text-lg font-semibold">Sabores</h2>
        {varios && <span className="text-sm font-medium text-muted">{producto.sabores.length}</span>}
      </header>
      {varios ? (
        <ul className="flex flex-wrap gap-1.5">
          {producto.sabores.map((s) => (
            <li key={s.id} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-light px-3 text-xs font-medium ring-1 ring-line">
              {s.nombre} <span className="font-mono text-[10px] text-muted">{s.sku}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm font-normal text-muted">Sin sabores: todo se cuenta junto. Si viene en varios sabores con el mismo precio, escribilos aquí; el primero le pone nombre al que ya tenés.</p>
      )}
      {puedeEditar && <Agregar onAgregar={onAgregar} />}
    </section>
  );
}
