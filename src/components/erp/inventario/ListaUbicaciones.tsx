/**
 * ListaUbicaciones.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Agregar bodegas y tiendas, cambiarles el nombre y encender
 *            desde cuáles se vende.
 *
 * POR QUÉ EXISTE: Al recibir una compra hay que elegir dónde se guarda, y
 *            no se sabía cómo crear esos lugares (dueño, 27-dic-2026).
 *
 * DEPENDE DE: hooks/useUbicaciones.ts, lib/ubicaciones.ts
 * USADO EN:   app/(erp)/inventario/ubicaciones/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, Pencil, Plus, Store, Warehouse } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Interruptor } from '@/components/ui/Interruptor';
import type { useUbicaciones } from '@/hooks/useUbicaciones';
import { cn } from '@/lib/cn';
import { errorNombreUbicacion, LARGO_NOMBRE_UBICACION } from '@/lib/ubicaciones';
import type { Ubicacion } from '@/types/inventario';
import { EsqueletoLista } from '../EsqueletoLista';

type Datos = ReturnType<typeof useUbicaciones>;
const TIPOS = [
  { vendible: false, Icon: Warehouse, titulo: 'Bodega', texto: 'Solo guarda mercadería.' },
  { vendible: true, Icon: Store, titulo: 'Tienda', texto: 'Guarda y vende.' },
];
const BOTON = 'inline-flex h-11 items-center justify-center gap-1.5 rounded-tile px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 lg:h-10';

function NuevaUbicacion({ d }: { d: Datos }) {
  const [vendible, setVendible] = useState(false);
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | null>(null);
  const crear = async () => {
    const falta = errorNombreUbicacion(nombre, d.data.map((u) => u.nombre));
    setError(falta);
    if (!falta && await d.crear(nombre, vendible)) setNombre('');
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); void crear(); }} className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line md:p-5">
      <h2 className="font-semibold">Agregar</h2>
      <div role="radiogroup" aria-label="Tipo" className="grid grid-cols-2 gap-2">
        {TIPOS.map(({ vendible: v, Icon, titulo, texto }) => (
          <button key={titulo} type="button" role="radio" aria-checked={v === vendible} onClick={() => setVendible(v)}
            className={cn('flex min-w-0 flex-col gap-1 rounded-tile p-3 text-left ring-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary', v === vendible ? 'bg-primary-soft ring-primary' : 'ring-line hover:bg-light')}>
            <Icon size={19} className="text-primary dark:text-dark" aria-hidden />
            <span className="text-sm font-semibold">{titulo}</span><span className="text-xs text-muted">{texto}</span>
          </button>
        ))}
      </div>
      <Input label="Nombre" placeholder={vendible ? 'Ej. Tienda zona 11' : 'Ej. Bodega principal'} maxLength={LARGO_NOMBRE_UBICACION} value={nombre} error={error ?? undefined} onChange={(e) => setNombre(e.target.value)} />
      <button type="submit" disabled={d.enviando} className={cn(BOTON, 'bg-fuerte text-fuerte-ink hover:bg-fuerte-soft')}><Plus size={17} aria-hidden /> Agregar {vendible ? 'tienda' : 'bodega'}</button>
    </form>
  );
}

function FilaUbicacion({ u, d }: { u: Ubicacion; d: Datos }) {
  const [nombre, setNombre] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const Icon = u.vendible ? Store : Warehouse;
  // Al menos una queda encendida: sin ninguna no se podría vender.
  const ultima = u.vendible && d.data.filter((x) => x.vendible).length === 1;
  const guardar = async () => {
    const falta = errorNombreUbicacion(nombre ?? '', d.data.filter((x) => x.id !== u.id).map((x) => x.nombre));
    setError(falta);
    if (!falta && await d.renombrar(u.id, nombre ?? '')) setNombre(null);
  };
  if (nombre !== null) {
    return (
      <li className="rounded-card bg-surface p-4 shadow-card ring-1 ring-line">
        <form onSubmit={(e) => { e.preventDefault(); void guardar(); }} className="flex items-end gap-2">
          <div className="min-w-0 flex-1"><Input label="Nombre" autoFocus maxLength={LARGO_NOMBRE_UBICACION} value={nombre} error={error ?? undefined} onChange={(e) => setNombre(e.target.value)} /></div>
          <button type="submit" disabled={d.enviando} className={cn(BOTON, 'bg-fuerte text-fuerte-ink')}><Check size={16} aria-hidden /> Guardar</button>
        </form>
      </li>
    );
  }
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-card bg-surface p-4 shadow-card ring-1 ring-line">
      <Icon size={20} className="flex-none text-primary dark:text-dark" aria-hidden />
      <span className="min-w-0 flex-1 break-words font-semibold">{u.nombre}</span>
      <Interruptor texto="Se vende aquí" valor={u.vendible} disabled={d.enviando || ultima} onCambiar={(v) => void d.vender(u.id, v)} />
      <button type="button" onClick={() => setNombre(u.nombre)} aria-label={`Cambiar el nombre de ${u.nombre}`} className="grid size-11 flex-none place-items-center rounded-tile text-muted hover:bg-track hover:text-dark lg:size-9"><Pencil size={16} aria-hidden /></button>
    </li>
  );
}

export function ListaUbicaciones({ d }: { d: Datos }) {
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <NuevaUbicacion d={d} />
      {d.isLoading && d.data.length === 0 ? <EsqueletoLista /> : <ul className="flex flex-col gap-2.5">{d.data.map((u) => <FilaUbicacion key={u.id} u={u} d={d} />)}</ul>}
    </div>
  );
}
