/**
 * SugeridosCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lista por marcar de lo sugerido para el proveedor: por agotarse (ya marcado) y lo que se compra seguido.
 *
 * POR QUÉ EXISTE: Antes era una ventana encima de la compra; el dueño pidió marcarlos en la misma pantalla (28-dic-2026).
 *
 * DEPENDE DE: lib/sugeridosCompra.ts, hooks/{useSugerenciasProveedor,useRegularesProveedor}.ts
 * USADO EN:   components/erp/compras/comprar/PasoPuntoCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import type { RegularesProveedor } from '@/hooks/useRegularesProveedor';
import type { SugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { fechaCorta, hoyGT } from '@/lib/dates';
import { estaMarcado, unirSugeridos, type Sugerido } from '@/lib/sugeridosCompra';
import type { Producto } from '@/types/catalogo';
import { CifraTabla } from '../../CifraTabla';
import { textoCantidadSugerida, textoEstado } from '../sugerencias/FilaSugerenciaProveedor';

const A_LA_VISTA = 8;

interface SugeridosCompraProps {
  sugerencias: SugerenciasProveedor;
  regulares: RegularesProveedor;
  puestos: ReadonlySet<string>;
  onAgregar: (p: Producto, presentacionId?: string) => void;
}

function datosDe(s: Sugerido, hoy: string) {
  if (s.urgente) return { nombre: s.item.nombre, detalle: `${textoEstado(s.item)} · pedir ${textoCantidadSugerida(s.item)}`, costo: s.item.ultimoCostoPresentacion };
  const r = s.item;
  return { nombre: r.producto.nombre, detalle: `${nombrePresentable(r.presentacion)} · en ${r.veces} ${enPlural(r.veces, 'compra')}, ${fechaCorta(r.fecha, hoy)}`, costo: r.costo };
}

function Fila({ s, marcado, hoy, onTocar }: { s: Sugerido; marcado: boolean; hoy: string; onTocar: () => void }) {
  const d = datosDe(s, hoy);
  return (
    <li>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 hover:bg-light">
        <input type="checkbox" checked={marcado} onChange={onTocar} className="size-5 flex-none accent-primary" />
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm font-medium text-dark">{d.nombre}</span>
          <span className={cn('block text-xs', s.urgente && s.item.urgencia === 'agotado' ? 'text-gold-ink' : 'text-muted')}>{d.detalle}</span>
        </span>
        <span className="flex-none text-sm text-dark">{d.costo === null ? 'Sin costo' : <CifraTabla monto={d.costo} />}</span>
      </label>
    </li>
  );
}

export function SugeridosCompra({ sugerencias, regulares, puestos, onAgregar }: SugeridosCompraProps) {
  const [tocados, setTocados] = useState<ReadonlySet<string>>(new Set());
  const [todos, setTodos] = useState(false);
  if (sugerencias.isLoading || regulares.isLoading) return <p role="status" className="px-4 py-3 text-sm text-muted">Buscando lo que le compra a este proveedor…</p>;
  const lista = unirSugeridos(sugerencias.error ? [] : sugerencias.items, regulares.items, puestos);
  if (lista.length === 0) return null;
  const hoy = hoyGT();
  const marcados = lista.filter((s) => estaMarcado(s, tocados));
  const tocar = (id: string) => setTocados((t) => { const n = new Set(t); if (!n.delete(id)) n.add(id); return n; });
  const agregar = () => {
    sugerencias.agregar(marcados.flatMap((s) => (s.urgente ? [s.item] : [])));
    marcados.forEach((s) => { if (!s.urgente) onAgregar(s.item.producto, s.item.presentacionId); });
    setTocados(new Set());
  };
  return (
    <section aria-label="Sugerido de este proveedor" className="overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-line py-1.5 pl-4 pr-2">
        <h2 className="text-sm font-semibold text-dark">Sugerido de este proveedor</h2>
        <button type="button" onClick={agregar} disabled={marcados.length === 0}
          className="inline-flex min-h-11 items-center rounded-tile px-3 text-sm font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:text-muted dark:text-dark lg:min-h-9">
          Agregar <span className="hidden sm:inline">&nbsp;marcados</span>&nbsp;({marcados.length})
        </button>
      </div>
      <ul className="divide-y divide-line">
        {(todos ? lista : lista.slice(0, A_LA_VISTA)).map((s) => <Fila key={s.id} s={s} hoy={hoy} marcado={estaMarcado(s, tocados)} onTocar={() => tocar(s.id)} />)}
      </ul>
      {!todos && lista.length > A_LA_VISTA && (
        <button type="button" onClick={() => setTodos(true)} className="min-h-11 w-full border-t border-line text-sm font-medium text-muted hover:bg-light hover:text-dark">Ver los {lista.length}</button>
      )}
    </section>
  );
}
