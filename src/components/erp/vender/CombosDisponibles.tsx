/**
 * CombosDisponibles.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Botón discreto «Promos (N) · F6» junto al buscador que
 *            despliega una ventana emergente amplia (Hoja amplia) con
 *            todas las promociones y combos activos para elegir rápido.
 *
 * POR QUÉ EXISTE: Mantiene limpia la pantalla principal de /vender y,
 *            al presionar F6, muestra las promociones en grande (2–3
 *            columnas) con su regla, cupo restante y estado claro.
 *
 * DEPENDE DE: components/ui/Hoja.tsx, Button.tsx, lib/comboSchemas.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Gift, Search, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { cn } from '@/lib/cn';
import { queEs, type Combo } from '@/lib/comboSchemas';
import { tieneMouse } from '@/lib/dispositivo';

interface CombosDisponiblesProps {
  combos: Combo[];
  abierto: boolean;
  enTicket: (c: Combo) => number;
  maxVeces: (c: Combo) => number | null;
  error: string | null;
  onAlternar: () => void;
  onCerrar: () => void;
  onAbrir: (c: Combo) => void;
  onReintentar: () => void;
}

const normal = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function TarjetaPromo({ combo, agotado, quedan, onAbrir }: {
  combo: Combo; agotado: boolean; quedan: number | null; onAbrir: () => void;
}) {
  return (
    <li>
      <button type="button" disabled={agotado} onClick={onAbrir}
        className={cn(
          'flex h-full min-h-[104px] w-full flex-col justify-between gap-3 rounded-card p-4 text-left ring-1 transition-colors',
          agotado
            ? 'cursor-not-allowed bg-light opacity-50 ring-line'
            : 'bg-light ring-line hover:bg-track hover:ring-fuerte/45 focus-visible:ring-2 focus-visible:ring-fuerte',
        )}>
        <div className="flex items-start justify-between gap-2">
          <span className="grid size-9 flex-none place-items-center rounded-tile bg-surface text-dark ring-1 ring-line">
            <Gift size={17} strokeWidth={1.75} aria-hidden />
          </span>
          <span className={cn(
            'tabular rounded-full px-2.5 py-0.5 text-xs font-medium',
            agotado ? 'bg-track text-muted' : 'bg-mint-soft text-mint-dark',
          )}>
            {agotado ? 'Límite alcanzado' : quedan !== null ? `Quedan ${quedan}` : 'Disponible'}
          </span>
        </div>
        <div>
          <p className="text-base font-semibold tracking-tight text-dark">{combo.nombre}</p>
          <p className="mt-0.5 text-xs text-muted">{queEs(combo)}</p>
        </div>
      </button>
    </li>
  );
}

function HojaPromos({ combos, enTicket, maxVeces, error, onAbrir, onReintentar, onCerrar }: Pick<
  CombosDisponiblesProps, 'combos' | 'enTicket' | 'maxVeces' | 'error' | 'onAbrir' | 'onReintentar' | 'onCerrar'
>) {
  const [filtro, setFiltro] = useState('');
  const q = normal(filtro.trim());
  const visibles = q ? combos.filter((c) => normal(`${c.nombre} ${queEs(c)}`).includes(q)) : combos;
  return (
    <Hoja amplia titulo="Promociones y combos activos" subtitulo="Seleccione una promoción para armarla y agregarla al ticket." onCerrar={onCerrar}>
      {error && (
        <p role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink ring-1 ring-gold-dark/20">
          <span>Las promociones no cargaron: {error}</span>
          <button type="button" onClick={onReintentar} className="underline">Reintentar</button>
        </p>
      )}
      {combos.length > 6 && (
        <label className="flex h-11 w-full items-center gap-2.5 rounded-tile bg-light px-3.5 ring-1 ring-fuerte/25 focus-within:ring-2 focus-within:ring-fuerte">
          <Search size={17} className="text-dark/70" aria-hidden />
          <input value={filtro} onChange={(e) => setFiltro(e.target.value)} autoFocus={tieneMouse()}
            placeholder="Busque una promoción o combo…" aria-label="Buscar promoción"
            className="min-w-0 flex-1 bg-transparent text-base lg:text-sm text-dark outline-none placeholder:text-muted" />
          {filtro && (
            <button type="button" tabIndex={-1} aria-label="Limpiar filtro" onClick={() => setFiltro('')}
              className="grid size-6 place-items-center rounded text-muted hover:bg-track hover:text-dark"><X size={14} aria-hidden /></button>
          )}
        </label>
      )}
      <ul className="grid grid-cols-1 gap-3 p-0.5 sm:grid-cols-2 lg:grid-cols-3">
        {visibles.map((c) => (
          <TarjetaPromo key={c.id} combo={c} agotado={maxVeces(c) === 0}
            quedan={c.modo === 'regalo' ? Math.max(0, (c.cupoRegalos ?? 0) - enTicket(c) * c.regalo) : null}
            onAbrir={() => onAbrir(c)} />
        ))}
      </ul>
      {visibles.length === 0 && <p className="py-6 text-center text-sm text-muted">Ninguna promoción coincide con «{filtro}».</p>}
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex justify-end border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6"><Button variant="ghost" onClick={onCerrar}>Cerrar (Esc)</Button></div>
    </Hoja>
  );
}

export function CombosDisponibles(props: CombosDisponiblesProps) {
  const { combos, abierto, error, onAlternar, onCerrar, onAbrir } = props;
  if (combos.length === 0 && !error) return null;
  const activos = combos.filter((c) => props.maxVeces(c) !== 0).length;
  return (
    <>
      <button type="button" tabIndex={-1} onClick={onAlternar} aria-expanded={abierto} aria-haspopup="dialog"
        className={cn(
          'inline-flex h-[52px] flex-none items-center gap-2 rounded-card px-3.5 text-sm font-medium shadow-card ring-1 transition-colors',
          abierto ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-dark ring-fuerte/20 hover:bg-track',
        )}>
        <Gift size={16} strokeWidth={1.75} aria-hidden />
        <span>Promos</span>
        <span className={cn('tabular rounded-full px-1.5 py-0.5 text-xs font-medium',
          abierto ? 'bg-fuerte-ink/15 text-fuerte-ink' : error ? 'bg-gold-soft text-gold-ink' : 'bg-track text-dark')}>
          {error ? '!' : activos}
        </span>
        <kbd className={cn('hidden rounded px-1 py-0.5 text-xs xl:inline',
          abierto ? 'bg-fuerte-ink/15 text-fuerte-ink' : 'bg-light text-muted ring-1 ring-line')}>F6</kbd>
      </button>
      {abierto && (
        <HojaPromos combos={combos} enTicket={props.enTicket} maxVeces={props.maxVeces} error={error}
          onAbrir={(c) => { onCerrar(); onAbrir(c); }} onReintentar={props.onReintentar} onCerrar={onCerrar} />
      )}
    </>
  );
}
