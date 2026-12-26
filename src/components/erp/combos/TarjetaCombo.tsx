/**
 * TarjetaCombo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un combo en la lista: qué es («Pagá 6, llevá 1 de regalo»
 *            o «3 por Q25.00»), qué productos entran, cuánto queda y los
 *            botones para activarlo, pausarlo, cambiarlo o sumar regalos.
 *
 * POR QUÉ EXISTE: El dueño ve de un vistazo si el combo sigue saliendo en
 *            Vender y cuántos regalos le quedan. Solo pinta.
 *
 * DEPENDE DE: lib/comboSchemas.ts, hooks/useCombos.ts (tipo)
 * USADO EN:   components/erp/combos/PantallaCombos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Gift, Pause, Pencil, Play, Plus, Square } from 'lucide-react';
import { useId, useState } from 'react';
import type { EstadoCombo } from '@/hooks/useCombos';
import { cn } from '@/lib/cn';
import { combosQueQuedan, queEs, type Combo } from '@/lib/comboSchemas';

interface TarjetaComboProps {
  combo: Combo;
  enviando: boolean;
  onEditar: () => void;
  onEstado: (e: EstadoCombo) => void;
  onSumarRegalos: (n: number) => void;
}

const BOTON_BASE = 'inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-sm font-semibold ring-1 disabled:opacity-60 lg:h-10 lg:min-h-0';
const BOTON = cn(BOTON_BASE, 'bg-surface ring-line hover:bg-light');

function Quedan({ c }: { c: Combo }) {
  const quedan = combosQueQuedan(c);
  const regalos = c.modo === 'regalo' ? `${c.cupoRegalos ?? 0} de regalo · ` : '';
  const texto = quedan === null ? `${regalos}sin tope` : `${regalos}alcanza para ${quedan} combo${quedan === 1 ? '' : 's'}`;
  return <p className={cn('text-sm font-medium', quedan === 0 ? 'text-gold-ink' : 'text-mint-dark')}>{texto} · vendidos {c.usados}</p>;
}

function SumarRegalos({ enviando, onSumar }: { enviando: boolean; onSumar: (n: number) => void }) {
  const [n, setN] = useState('');
  const id = useId();
  const valor = Number(n);
  return (
    <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (Number.isInteger(valor) && valor !== 0) { onSumar(valor); setN(''); } }}>
      <label className="sr-only" htmlFor={id}>Regalos que llegaron</label>
      <input id={id} inputMode="numeric" value={n} onChange={(e) => setN(e.target.value)} placeholder="+18"
        className="min-h-11 w-20 rounded-tile bg-light px-2 text-center font-semibold outline-none ring-1 ring-line focus:ring-2 focus:ring-primary lg:h-10 lg:min-h-0" />
      <button type="submit" className={BOTON} disabled={enviando}><Plus size={16} aria-hidden /> Regalos</button>
    </form>
  );
}

// Terminar no tiene vuelta: pide un segundo toque.
function Terminar({ enviando, onTerminar }: { enviando: boolean; onTerminar: () => void }) {
  const [seguro, setSeguro] = useState(false);
  return (
    // Ancho fijo: el segundo toque cae en el mismo lugar aunque cambie el texto.
    <button type="button" className={cn(BOTON_BASE, 'ml-auto w-40 justify-center', seguro ? 'bg-gold-soft text-gold-ink ring-gold-dark/25 hover:bg-gold-soft/80' : 'bg-surface text-muted ring-line hover:bg-light')} disabled={enviando}
      onClick={() => (seguro ? onTerminar() : setSeguro(true))} onBlur={() => setSeguro(false)}
      aria-label={seguro ? 'Confirmar: terminar el combo, no se puede deshacer' : 'Terminar el combo'}>
      <Square size={16} aria-hidden /> {seguro ? 'Sí, terminar' : 'Terminar'}
    </button>
  );
}

export function TarjetaCombo({ combo: c, enviando, onEditar, onEstado, onSumarRegalos }: TarjetaComboProps) {
  const activo = c.estado === 'activa';
  const nombres = (rol: 'paga' | 'regalo') => c.items.filter((i) => i.rol === rol).map((i) => `${i.producto} · ${i.presentacion}`).join(', ');
  return (
    <li className="flex flex-col gap-2 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line">
      <div className="flex flex-wrap items-baseline gap-2">
        <h2 className="text-lg font-semibold">{c.nombre}</h2>
        <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', activo ? 'bg-mint-soft text-mint-dark' : 'bg-light text-muted')}>
          {activo ? 'Activo' : c.estado === 'pausada' ? 'Pausado' : 'Borrador'}
        </span>
        <span className="tabular whitespace-nowrap ml-auto text-sm font-semibold text-primary">{queEs(c)}</span>
      </div>
      <p className="text-sm font-normal text-muted">Se paga: {nombres('paga')}</p>
      {c.modo === 'regalo' && <p className="flex items-center gap-1.5 text-sm font-normal text-muted"><Gift size={14} aria-hidden /> De regalo: {nombres('regalo')}</p>}
      <Quedan c={c} />
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2">
        {activo
          ? <button type="button" className={BOTON} disabled={enviando} onClick={() => onEstado('pausada')}><Pause size={16} aria-hidden /> Pausar</button>
          : <button type="button" className={cn(BOTON_BASE, 'bg-primary text-white ring-primary hover:bg-primary-dark')} disabled={enviando} onClick={() => onEstado('activa')}><Play size={16} aria-hidden /> Activar</button>}
        {!activo && <button type="button" className={BOTON} disabled={enviando} onClick={onEditar}><Pencil size={16} aria-hidden /> Cambiar</button>}
        {c.modo === 'regalo' && <SumarRegalos enviando={enviando} onSumar={onSumarRegalos} />}
        <Terminar enviando={enviando} onTerminar={() => onEstado('terminada')} />
      </div>
    </li>
  );
}
