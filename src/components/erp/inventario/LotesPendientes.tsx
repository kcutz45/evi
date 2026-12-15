/**
 * LotesPendientes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de bodega para anotar el lote y el vencimiento de
 *            lo que se recibió sin tiempo de hacerlo.
 *
 * POR QUÉ EXISTE: Al recibir diez camiones juntos el lote queda
 *            pendiente; aquí se completa con calma, uno por uno, para
 *            que el control de vencimientos quede al día.
 *
 * USADO EN:   app/(erp)/inventario/lotes-pendientes/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft, Check, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { enPlural } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { RUTA_INVENTARIO } from '@/lib/routes';
import type { LotePendiente } from '@/types/compras';
import { CAMPO } from './CampoFila';

interface LotesPendientesProps {
  lotes: LotePendiente[];
  // Devuelve true si quedó guardado.
  onCompletar: (id: string, codigo: string, vence: string) => Promise<boolean>;
}

function Fila({ lote, onCompletar }: { lote: LotePendiente; onCompletar: LotesPendientesProps['onCompletar'] }) {
  const [codigo, setCodigo] = useState('');
  const [vence, setVence] = useState('');
  const [enviando, setEnviando] = useState(false);
  const listo = codigo.trim() !== '' && vence !== '';
  const guardar = async () => {
    setEnviando(true);
    await onCompletar(lote.id, codigo, vence);
    setEnviando(false);
  };
  return (
    <li className="grid grid-cols-2 items-center gap-2 rounded-card bg-surface p-3 shadow-card ring-1 ring-line lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_9rem_11rem_7.5rem]">
      <div className="col-span-2 min-w-0 lg:col-span-1">
        <p className="truncate font-semibold">{lote.producto}</p>
        <p className="text-xs font-medium text-muted">{lote.ubicacion}</p>
      </div>
      <p className="col-span-2 text-sm font-semibold lg:col-span-1">{lote.cantidad} {enPlural(lote.cantidad, lote.base)}</p>
      <input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Lote" aria-label={`Lote de ${lote.producto}`} className={CAMPO} />
      <input type="date" value={vence} onChange={(e) => setVence(e.target.value)} aria-label={`Vence ${lote.producto}`} className={CAMPO} />
      <button type="button" disabled={!listo || enviando} onClick={() => void guardar()}
        className={cn('col-span-2 inline-flex h-11 items-center justify-center gap-1.5 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink lg:col-span-1',
          'hover:bg-fuerte-soft disabled:opacity-40')}>
        {enviando ? <Loader2 size={16} className="motion-safe:animate-spin" aria-label="Guardando" /> : <><Check size={16} aria-hidden /> Guardar</>}
      </button>
    </li>
  );
}

export function LotesPendientes({ lotes, onCompletar }: LotesPendientesProps) {
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <Link href={RUTA_INVENTARIO} className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium text-muted hover:text-dark lg:min-h-0"><ArrowLeft size={16} aria-hidden /> Inventario</Link>
        <h1 className="text-2xl font-semibold tracking-tight">Lotes pendientes <span className="text-base font-medium text-muted">{lotes.length}</span></h1>
        <p className="max-w-2xl text-sm font-normal text-muted">Mercadería que se recibió sin anotar lote ni vencimiento. Ya se puede vender; anotalos para que el control de fechas quede completo.</p>
      </header>
      {lotes.length === 0 ? (
        <p className="rounded-card bg-surface px-6 py-12 text-center text-sm font-medium text-muted ring-1 ring-line">No hay lotes pendientes. Todo está al día.</p>
      ) : (
        <ul className="flex flex-col gap-2">{lotes.map((l) => <Fila key={`${l.id}-${l.ubicacion}`} lote={l} onCompletar={onCompletar} />)}</ul>
      )}
    </div>
  );
}
