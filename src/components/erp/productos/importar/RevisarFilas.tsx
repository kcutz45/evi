/**
 * RevisarFilas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Vista previa del Excel: cuántos están listos, cuáles hay que
 *            corregir y cuáles ya existían, antes de guardar nada.
 *
 * POR QUÉ EXISTE: Una subida masiva no se deshace con un botón; por eso se
 *            ve primero. Los avisos dicen la misma fila que se ve en Excel.
 *
 * DEPENDE DE: lib/importarProductos.ts
 * USADO EN:   components/erp/productos/importar/PantallaImportar.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { listas, type FilaImportada } from '@/lib/importarProductos';

type Grupo = 'listos' | 'corregir' | 'existen';
/** Pintar mil filas de una vez traba el teléfono. */
const POR_VISTA = 50;
const productosTexto = (n: number) => `${n} ${n === 1 ? 'producto' : 'productos'}`;

function Fila({ f }: { f: FilaImportada }) {
  const [base, otra] = f.producto.presentaciones;
  const datos = [f.categoria, f.producto.marca, base?.codigo].filter(Boolean).join(' · ');
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <span className="tabular w-14 flex-none pt-0.5 text-xs text-muted">Fila {f.numero}</span>
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold text-dark">{f.nombre || 'Sin nombre'}</p>
        {datos && <p className="break-words text-xs text-muted">{datos}</p>}
        {f.errores.map((e) => <p key={e} className="mt-1 text-sm font-medium text-gold-ink">{e}</p>)}
      </div>
      <div className="tabular flex-none text-right text-sm">
        <p className="font-medium text-dark">{base?.precio === undefined ? <span className="text-muted">Sin precio</span> : formatCurrency(base.precio)}</p>
        {otra && <p className="text-xs text-muted">{otra.nombre}{otra.precio === undefined ? '' : ` ${formatCurrency(otra.precio)}`}</p>}
      </div>
    </li>
  );
}

function Pestana({ texto, cuantos, activa, alerta, onClick }: { texto: string; cuantos: number; activa: boolean; alerta?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={activa} onClick={onClick}
      className={cn('flex min-w-0 flex-1 flex-col items-start rounded-card bg-surface px-3.5 py-3 text-left shadow-card ring-1 transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary', activa ? 'ring-2 ring-primary' : 'ring-line')}>
      <span className={cn('tabular text-xl font-semibold tracking-tight', alerta && cuantos > 0 ? 'text-gold-ink' : 'text-dark')}>{cuantos}</span>
      <span className="text-xs leading-snug text-muted">{texto}</span>
    </button>
  );
}

function Lista({ filas }: { filas: FilaImportada[] }) {
  const [vistas, setVistas] = useState(POR_VISTA);
  if (filas.length === 0) return <p className="rounded-sheet bg-surface px-4 py-8 text-center text-sm text-muted shadow-card ring-1 ring-line">No hay ninguno.</p>;
  return (
    <div className="overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <ul className="divide-y divide-line">{filas.slice(0, vistas).map((f) => <Fila key={f.clave} f={f} />)}</ul>
      {filas.length > vistas && (
        <button type="button" onClick={() => setVistas((v) => v + POR_VISTA)} className="min-h-11 w-full border-t border-line text-sm font-semibold text-primary hover:bg-track dark:text-dark">
          Ver más ({filas.length - vistas})
        </button>
      )}
    </div>
  );
}

interface RevisarFilasProps { archivo: string; filas: FilaImportada[]; categoriasNuevas: string[]; conPrecios: boolean; error: string | null; onSubir: () => void; onOtro: () => void }

export function RevisarFilas({ archivo, filas, categoriasNuevas, conPrecios, error, onSubir, onOtro }: RevisarFilasProps) {
  const grupos: Record<Grupo, FilaImportada[]> = { listos: listas(filas), corregir: filas.filter((f) => f.errores.length > 0), existen: filas.filter((f) => f.existe) };
  const [grupo, setGrupo] = useState<Grupo>(grupos.corregir.length > 0 ? 'corregir' : 'listos');
  const n = grupos.listos.length;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2.5">
        <Pestana texto="Listos" cuantos={n} activa={grupo === 'listos'} onClick={() => setGrupo('listos')} />
        <Pestana texto="Por corregir" cuantos={grupos.corregir.length} activa={grupo === 'corregir'} alerta onClick={() => setGrupo('corregir')} />
        <Pestana texto="Ya existen" cuantos={grupos.existen.length} activa={grupo === 'existen'} onClick={() => setGrupo('existen')} />
      </div>
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">{error}</p>}
      {grupos.corregir.length > 0 && <p className="text-sm text-muted">Corrija esas filas en Excel y vuelva a elegir el archivo, o suba ahora las que están listas.</p>}
      {categoriasNuevas.length > 0 && <p className="text-sm text-muted">Categorías que se crearán: <span className="font-medium text-dark">{categoriasNuevas.join(', ')}</span>.</p>}
      {!conPrecios && <p className="text-sm text-muted">Se suben sin precio: su rol no cambia precios.</p>}
      <Lista key={grupo} filas={grupos[grupo]} />
      <div className="sticky bottom-24 z-10 flex flex-col gap-2 rounded-sheet bg-surface p-3 shadow-float ring-1 ring-line sm:flex-row sm:items-center sm:justify-between lg:bottom-4">
        <p className="min-w-0 truncate px-1 text-xs text-muted">{archivo}</p>
        <div className="flex gap-2">
          <Button variant="soft" className="flex-1 whitespace-nowrap sm:flex-none" onClick={onOtro}>Otro archivo</Button>
          <Button className="flex-1 whitespace-nowrap sm:flex-none" disabled={n === 0} onClick={onSubir}>Subir {productosTexto(n)}</Button>
        </div>
      </div>
    </div>
  );
}
