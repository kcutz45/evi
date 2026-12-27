/**
 * SugeridasCategorias.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lista con casillas de las categorías sugeridas para el rubro:
 *            se marcan las que se quieren y se agregan juntas.
 *
 * POR QUÉ EXISTE: El dueño (27-dic-2026) no quería burbujas: así se ve cuáles
 *            se incluyen y cuáles no antes de agregarlas.
 *
 * USADO EN:   components/erp/categorias/Categorias.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

interface SugeridasProps {
  sugeridas: string[];
  giro: string;
  enviando: boolean;
  onAgregar: (nombres: string[]) => void;
}

function Casilla({ nombre, marcada, onCambiar }: { nombre: string; marcada: boolean; onCambiar: () => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 px-4 hover:bg-light">
      <input type="checkbox" checked={marcada} onChange={onCambiar} className="peer sr-only" />
      <span className={cn('grid size-5 flex-none place-items-center rounded-md ring-1 peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2', marcada ? 'bg-primary text-white ring-primary' : 'bg-surface text-transparent ring-line')}>
        <Check size={14} strokeWidth={3} aria-hidden />
      </span>
      <span className={cn('text-sm', marcada ? 'font-medium text-dark' : 'text-muted')}>{nombre}</span>
    </label>
  );
}

export function SugeridasCategorias({ sugeridas, giro, enviando, onAgregar }: SugeridasProps) {
  // Se guardan las que NO: todas empiezan marcadas, también las que lleguen después.
  const [fuera, setFuera] = useState<string[]>([]);
  if (sugeridas.length === 0) return null;
  const elegidas = sugeridas.filter((n) => !fuera.includes(n));
  const cambiar = (n: string) => setFuera((f) => (f.includes(n) ? f.filter((x) => x !== n) : [...f, n]));
  return (
    <section aria-label="Categorías sugeridas" className="overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-dark">Sugeridas para {giro}</h2>
          <p className="text-sm text-muted">Deje marcadas las que usa en su negocio.</p>
        </div>
        <button type="button" onClick={() => setFuera(elegidas.length > 0 ? sugeridas : [])} className="min-h-11 text-sm font-semibold text-primary hover:underline dark:text-dark">
          {elegidas.length > 0 ? 'Quitar todas' : 'Marcar todas'}
        </button>
      </div>
      <div className="grid grid-cols-1 py-1 sm:grid-cols-2 xl:grid-cols-3">
        {sugeridas.map((n) => <Casilla key={n} nombre={n} marcada={!fuera.includes(n)} onCambiar={() => cambiar(n)} />)}
      </div>
      <div className="border-t border-line px-4 py-3">
        <Button disabled={enviando || elegidas.length === 0} onClick={() => onAgregar(elegidas)}>
          {enviando ? 'Agregando…' : elegidas.length === 0 ? 'Marque al menos una' : `Agregar ${elegidas.length} ${elegidas.length === 1 ? 'categoría' : 'categorías'}`}
        </Button>
      </div>
    </section>
  );
}
