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

import { ArrowLeft, Info, ListPlus, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { RUTA_PRODUCTOS } from '@/lib/routes';
import type { ListaPrecios } from '@/types/precios';
import { EsqueletoLista } from '../EsqueletoLista';
import { AvisoEdicion, BotonEditar } from '../ModoEdicion';
import { enCascada } from '../movimiento';
import { FilaLista } from './FilaLista';

interface ListasPreciosProps {
  listas: ListaPrecios[];
  isLoading: boolean;
  enviando: boolean;
  onGuardar: (lista: { id?: string; nombre: string; archivada?: boolean }) => Promise<boolean>;
}

function NuevaLista({ enviando, onGuardar }: Pick<ListasPreciosProps, 'enviando' | 'onGuardar'>) {
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | undefined>();
  const crear = async () => {
    if (!nombre.trim()) return setError('Escribí un nombre, como Mayorista.');
    setError(undefined);
    if (await onGuardar({ nombre: nombre.trim() })) setNombre('');
  };
  return (
    <form className="flex flex-col gap-2 rounded-card bg-surface p-4 ring-1 ring-line sm:flex-row sm:items-start"
      onSubmit={(e) => { e.preventDefault(); void crear(); }}>
      <div className="flex-1">
        <Input label="Nueva lista" placeholder="Mayorista" maxLength={60} value={nombre} error={error} onChange={(e) => setNombre(e.target.value)} />
      </div>
      <button type="submit" disabled={enviando}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-black text-fuerte-ink hover:bg-fuerte-soft disabled:opacity-60 sm:mt-7">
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
        <Link href={RUTA_PRODUCTOS} className="inline-flex w-fit items-center gap-1.5 text-sm font-bold text-muted hover:text-dark">
          <ArrowLeft size={16} aria-hidden /> Productos
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-black tracking-tight">Listas de precios</h1>
          <BotonEditar editando={editando} onCambiar={setEditando} />
        </div>
      </header>
      <AvisoEdicion editando={editando} onCambiar={setEditando} que="las listas" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          {editando && <NuevaLista enviando={enviando} onGuardar={onGuardar} />}
          <p className="flex items-start gap-2 rounded-tile bg-primary-soft p-3 text-sm font-semibold text-primary">
            <Info size={18} className="mt-0.5 flex-none" aria-hidden />
            Los precios de cada lista se ponen en la ficha de cada producto. Asignarle una lista a un cliente llega con la fase de Clientes.
          </p>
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
