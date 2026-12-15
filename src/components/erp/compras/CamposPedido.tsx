/**
 * CamposPedido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Parte de la ficha del proveedor que dice cómo y cuándo se le
 *            pide: pasa el preventista, se le escribe o se va al mercado;
 *            qué días; cuántos días después llega; y cada cuántas semanas.
 *
 * POR QUÉ EXISTE: Con esto se arma el calendario de pedidos
 *            (lib/calendarioPedidos.ts). Solo pinta: recibe el valor y
 *            avisa cada cambio a la hoja.
 *
 * DEPENDE DE: lib/calendarioPedidos.ts, lib/dates.ts, lib/constants.ts
 * USADO EN:   components/erp/compras/HojaProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { cn } from '@/lib/cn';
import { DIAS_CORTOS, DIAS_LARGOS, lunesDe, resumenPedido, sumarDias, TEXTO_FORMA } from '@/lib/calendarioPedidos';
import { DIAS_POR_SEMANA, MAX_CADA_SEMANAS, MAX_DIAS_ENTREGA } from '@/lib/constants';
import { hoyGT } from '@/lib/dates';
import type { DiasPedido, FormaPedido } from '@/types/compras';

interface CamposPedidoProps {
  valor: DiasPedido;
  error?: string;
  onCambiar: (p: DiasPedido) => void;
}

const FORMAS = Object.keys(TEXTO_FORMA) as FormaPedido[];
const ETIQUETA = 'mb-1.5 text-sm font-medium text-muted';
const opcion = (activa: boolean) => cn('min-h-11 rounded-tile px-2 py-2.5 text-center text-sm font-semibold ring-1 transition lg:min-h-0',
  activa ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface ring-line hover:ring-dark');
const PREGUNTA_DIAS: Record<FormaPedido, string> = {
  preventista: '¿Qué días pasa?', mensaje: '¿Qué días le pedís?', mercado: '¿Qué días vas?',
};

function Dias({ dias, pregunta, onCambiar }: { dias: number[]; pregunta: string; onCambiar: (d: number[]) => void }) {
  const alternar = (d: number) => onCambiar(dias.includes(d) ? dias.filter((x) => x !== d) : [...dias, d].sort((a, b) => a - b));
  return (
    <fieldset>
      <legend className={ETIQUETA}>{pregunta}</legend>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: DIAS_POR_SEMANA }, (_, i) => i + 1).map((d) => (
          <button key={d} type="button" aria-pressed={dias.includes(d)} aria-label={DIAS_LARGOS[d - 1]} onClick={() => alternar(d)}
            className={cn(opcion(dias.includes(d)), 'px-0 text-xs sm:text-sm')}>{DIAS_CORTOS[d - 1]}</button>
        ))}
      </div>
    </fieldset>
  );
}

function Entrega({ valor, onCambiar }: { valor: number; onCambiar: (n: number) => void }) {
  return (
    <label className="flex flex-col">
      <span className={ETIQUETA}>¿Cuándo llega?</span>
      <select value={valor} onChange={(e) => onCambiar(Number(e.target.value))}
        className="h-12 rounded-tile bg-surface px-3 font-medium ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-primary">
        {Array.from({ length: MAX_DIAS_ENTREGA + 1 }, (_, n) => (
          <option key={n} value={n}>{n === 0 ? 'El mismo día' : `${n} día${n === 1 ? '' : 's'} después`}</option>
        ))}
      </select>
    </label>
  );
}

function Frecuencia({ valor, onCambiar }: { valor: DiasPedido; onCambiar: (p: DiasPedido) => void }) {
  const lunes = lunesDe(hoyGT());
  const tocaEsta = valor.desde === null || valor.desde === lunes;
  const cada = (n: number) => onCambiar({ ...valor, cadaSemanas: n, desde: n > 1 ? valor.desde ?? lunes : null });
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={ETIQUETA}>¿Cada cuánto?</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Array.from({ length: MAX_CADA_SEMANAS }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" role="radio" aria-checked={valor.cadaSemanas === n} onClick={() => cada(n)}
            className={opcion(valor.cadaSemanas === n)}>{n === 1 ? 'Cada semana' : `Cada ${n}`}</button>
        ))}
      </div>
      {valor.cadaSemanas > 1 && (
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="¿Esta semana le toca?">
          <button type="button" role="radio" aria-checked={tocaEsta} onClick={() => onCambiar({ ...valor, desde: lunes })}
            className={opcion(tocaEsta)}>Le toca esta semana</button>
          <button type="button" role="radio" aria-checked={!tocaEsta} onClick={() => onCambiar({ ...valor, desde: sumarDias(lunes, DIAS_POR_SEMANA) })}
            className={opcion(!tocaEsta)}>Le toca la otra</button>
        </div>
      )}
    </fieldset>
  );
}

export function CamposPedido({ valor, error, onCambiar }: CamposPedidoProps) {
  return (
    <section aria-label="Cómo le pedís" className="flex flex-col gap-3 rounded-card bg-light p-3">
      <fieldset>
        <legend className={ETIQUETA}>¿Cómo le pedís?</legend>
        <div className="grid grid-cols-3 gap-2">
          {FORMAS.map((f) => (
            <button key={f} type="button" role="radio" aria-checked={valor.forma === f} onClick={() => onCambiar({ ...valor, forma: f })}
              className={opcion(valor.forma === f)}>{TEXTO_FORMA[f].nombre}</button>
          ))}
        </div>
      </fieldset>
      <Dias dias={valor.dias} pregunta={PREGUNTA_DIAS[valor.forma]} onCambiar={(dias) => onCambiar({ ...valor, dias })} />
      {valor.dias.length > 0 && valor.forma !== 'mercado' && <Entrega valor={valor.entregaEn} onCambiar={(entregaEn) => onCambiar({ ...valor, entregaEn })} />}
      {valor.dias.length > 0 && <Frecuencia valor={valor} onCambiar={onCambiar} />}
      <p className={cn('text-xs font-medium', error ? 'text-gold-ink' : 'text-muted-soft')}>{error ?? resumenPedido(valor)}</p>
    </section>
  );
}
