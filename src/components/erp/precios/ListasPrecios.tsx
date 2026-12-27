/**
 * ListasPrecios.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de listas de precios: crear una nueva
 *            ("Mayorista", "Tienditas"…), renombrar y archivar.
 *
 * POR QUÉ EXISTE: Fase 2b. Cada lista tiene sus propios precios y
 *            escalas; la principal ("Público") es la de siempre.
 *
 * DEPENDE DE: components/erp/precios/FilaLista.tsx
 * USADO EN:   app/(erp)/productos/listas/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ListPlus, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import type { ListaPrecios } from '@/types/precios';
import { EsqueletoLista } from '../EsqueletoLista';
import { PestanasProductos } from '../productos/PestanasProductos';
import { Sugerencias } from '../productos/Sugerencias';
import { AvisoEdicion, BotonEditar } from '../ModoEdicion';
import { enCascada } from '../movimiento';
import { FilaLista } from './FilaLista';

interface ListasPreciosProps {
  listas: ListaPrecios[];
  isLoading: boolean;
  enviando: boolean;
  onGuardar: (lista: { id?: string; nombre: string; archivada?: boolean }) => Promise<boolean>;
}

const PASOS = [
  'Cree la lista. Ejemplo: Mayorista.',
  'En la ficha del producto, Precios, ingrese el precio de esa lista.',
  'En el cliente, elija su tipo de precio. Al venderle, se aplica solo.',
];

function ComoFunciona() {
  return (
    <section aria-label="Qué es una lista de precios" className="flex flex-col gap-3 rounded-sheet bg-primary-soft p-4 text-sm">
      <p><span className="font-semibold">Una lista es un precio distinto según el cliente.</span> <span className="text-muted">El mismo aceite: Público Q22.00, Mayorista Q20.00.</span></p>
      <ol className="flex flex-col gap-2">
        {PASOS.map((p, i) => (
          <li key={p} className="flex items-start gap-2.5"><span className="tabular grid size-6 flex-none place-items-center rounded-full bg-surface text-xs font-semibold" aria-hidden>{i + 1}</span><span className="pt-0.5">{p}</span></li>
        ))}
      </ol>
    </section>
  );
}

const HABITUALES = ['Mayorista', 'Minorista', 'Distribuidor'];

function NuevaLista({ listas, enviando, onGuardar }: Pick<ListasPreciosProps, 'listas' | 'enviando' | 'onGuardar'>) {
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | undefined>();
  const crear = async () => {
    if (!nombre.trim()) return setError('Ingrese un nombre, como Mayorista.');
    setError(undefined);
    if (await onGuardar({ nombre: nombre.trim() })) setNombre('');
  };
  const faltan = HABITUALES.filter((h) => !listas.some((l) => l.nombre.toLowerCase() === h.toLowerCase()));
  return (
    <form className="flex flex-col gap-2 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line sm:flex-row sm:items-start"
      onSubmit={(e) => { e.preventDefault(); void crear(); }}>
      <div className="flex flex-1 flex-col gap-2">
        <Input label="Nueva lista" placeholder="Mayorista" maxLength={60} value={nombre} error={error} onChange={(e) => setNombre(e.target.value)} />
        {!nombre && <Sugerencias texto="Habituales:" opciones={faltan} enviando={enviando} onElegir={setNombre} />}
      </div>
      <button type="submit" disabled={enviando}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft disabled:opacity-60 sm:mt-[1.375rem] lg:h-10">
        {enviando ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <ListPlus size={18} aria-hidden />} Crear lista
      </button>
    </form>
  );
}

export function ListasPrecios({ listas, isLoading, enviando, onGuardar }: ListasPreciosProps) {
  const [editando, setEditando] = useState(false);
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <PestanasProductos />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Listas de precios</h1>
          <BotonEditar editando={editando} onCambiar={setEditando} />
        </div>
      </header>
      <AvisoEdicion editando={editando} onCambiar={setEditando} que="las listas" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <NuevaLista listas={listas} enviando={enviando} onGuardar={onGuardar} />
          <ComoFunciona />
        </div>
        {isLoading ? <EsqueletoLista /> : (
          <ul className="flex flex-col gap-2">
            {listas.map((l, i) => (
              <FilaLista key={l.id} lista={l} editable={editando} enviando={enviando} className={enCascada(i)}
                onGuardar={(c) => onGuardar({ id: l.id, ...c })} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
