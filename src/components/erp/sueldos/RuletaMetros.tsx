/**
 * RuletaMetros.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ruleta para elegir los metros a la redonda, de uno en uno.
 *
 * POR QUÉ EXISTE: Pedido del dueño (30-dic-2026): distancias cortas, elegidas
 *            girando. Se desliza con el dedo, con la rueda o con las flechas.
 *
 * DEPENDE DE: lib/jornadas.ts
 * USADO EN:   ./HojaUbicacion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, type KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';
import { RADIO_MAXIMO, RADIO_MINIMO } from '@/lib/jornadas';

const METROS = Array.from({ length: RADIO_MAXIMO - RADIO_MINIMO + 1 }, (_, i) => RADIO_MINIMO + i);
// Alto de cada número: h-11 (44 px).
const ALTO_PX = 44;
const PASOS: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5, Home: -METROS.length, End: METROS.length };
const dentro = (m: number) => Math.min(RADIO_MAXIMO, Math.max(RADIO_MINIMO, m));

export function RuletaMetros({ valor, onCambiar }: { valor: number; onCambiar: (metros: number) => void }) {
  const caja = useRef<HTMLDivElement>(null);
  const inicial = useRef(valor);
  // Con llaves: en navegadores nuevos scrollTo devuelve una promesa y el efecto no puede devolverla.
  const girar = (m: number, behavior: ScrollBehavior) => { void caja.current?.scrollTo({ top: (m - RADIO_MINIMO) * ALTO_PX, behavior }); };
  useEffect(() => { girar(inicial.current, 'auto'); }, []);
  const alGirar = () => {
    const m = dentro(RADIO_MINIMO + Math.round((caja.current?.scrollTop ?? 0) / ALTO_PX));
    if (m !== valor) onCambiar(m);
  };
  const alTeclear = (e: KeyboardEvent) => {
    const paso = PASOS[e.key];
    if (paso === undefined) return;
    e.preventDefault();
    const m = dentro(valor + paso);
    onCambiar(m);
    girar(m, 'auto');
  };
  return (
    <div className="relative h-[8.25rem] overflow-hidden rounded-card bg-light ring-1 ring-line focus-within:ring-2 focus-within:ring-primary">
      <span aria-hidden className="pointer-events-none absolute inset-x-2 top-11 h-11 rounded-tile bg-surface ring-1 ring-primary" />
      <div ref={caja} role="spinbutton" tabIndex={0} aria-label="Metros a la redonda" aria-valuemin={RADIO_MINIMO} aria-valuemax={RADIO_MAXIMO} aria-valuenow={valor}
        aria-valuetext={`${valor} metros`} onScroll={alGirar} onKeyDown={alTeclear}
        className="sin-barra relative h-full snap-y snap-mandatory overflow-y-auto overscroll-contain py-11 focus:outline-none">
        {METROS.map((m) => (
          <div key={m} aria-hidden onClick={() => girar(m, 'smooth')}
            className={cn('tabular flex h-11 cursor-pointer snap-center items-center justify-center transition-colors', m === valor ? 'text-lg font-semibold text-dark' : 'text-base text-muted')}>
            {m} m
          </div>
        ))}
      </div>
    </div>
  );
}
