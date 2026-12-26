/**
 * RielPasos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Riel de un asistente: "Paso 2 de 4" con anillo de avance y
 *            la lista de pasos (hecho ✓, actual, pendiente). En el
 *            celular se reduce a una barra de avance arriba.
 *
 * POR QUÉ EXISTE: docs/ERP_DISENO.md (Transom). Los pasos hechos se
 *            pueden tocar para volver a ellos.
 *
 * USADO EN:   components/erp/productos/AsistenteProducto.tsx (y los
 *             asistentes de compras e inventario, fase 3)
 * ---------------------------------------------------------------
 */
'use client';

import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

interface Paso {
  titulo: string;
  ayuda: string;
}

interface RielPasosProps {
  pasos: Paso[];
  actual: number;
  hecho: number;
  onIr: (n: number) => void;
}

// Anillo SVG: el ancho dinámico va en el trazo, no en un style inline.
function Anillo({ actual, total }: { actual: number; total: number }) {
  const r = 16;
  const largo = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 40 40" className="h-11 w-11 -rotate-90" aria-hidden>
      <circle cx="20" cy="20" r={r} className="fill-none stroke-track" strokeWidth="4" />
      <circle cx="20" cy="20" r={r} className="fill-none stroke-fuerte transition-all duration-500 ease-out" strokeWidth="4"
        strokeLinecap="round" strokeDasharray={largo} strokeDashoffset={largo * (1 - (actual + 1) / total)} />
    </svg>
  );
}

function Marca({ estado, n }: { estado: 'hecho' | 'actual' | 'pendiente'; n: number }) {
  return (
    <span className={cn('tabular grid h-6 w-6 flex-none place-items-center rounded-full text-xs font-medium',
      estado === 'hecho' && 'bg-mint-soft text-mint-dark ring-1 ring-mint-dark/20',
      estado === 'actual' && 'bg-fuerte text-fuerte-ink',
      estado === 'pendiente' && 'bg-light text-muted ring-1 ring-line')}>
      {estado === 'hecho' ? <Check size={13} strokeWidth={2.5} aria-hidden /> : n + 1}
    </span>
  );
}

export function RielPasos({ pasos, actual, hecho, onIr }: RielPasosProps) {
  const estado = (i: number) => (i === actual ? 'actual' : i < hecho || i < actual ? 'hecho' : 'pendiente');
  return (
    <nav aria-label="Pasos" className="flex flex-col gap-4 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line">
      <div className="flex items-center gap-3">
        <Anillo actual={actual} total={pasos.length} />
        <div>
          <p className="tabular text-sm font-semibold tracking-tight text-dark">Paso {actual + 1} de {pasos.length}</p>
          <p className="text-xs font-normal text-muted">{pasos[actual]?.titulo}</p>
        </div>
      </div>
      <ol className="hidden flex-col gap-1 lg:flex">
        {pasos.map((p, i) => (
          <li key={p.titulo}>
            <button type="button" disabled={i > hecho} onClick={() => onIr(i)} aria-current={i === actual ? 'step' : undefined}
              className={cn('flex w-full items-center gap-3 rounded-tile p-2 text-left transition-colors',
                i === actual ? 'bg-track' : 'hover:bg-light disabled:hover:bg-transparent')}>
              <Marca estado={estado(i)} n={i} />
              <span className="min-w-0">
                <span className={cn('block text-sm', estado(i) === 'actual' ? 'font-medium text-dark' : estado(i) === 'hecho' ? 'font-normal text-dark' : 'font-normal text-muted')}>{p.titulo}</span>
                <span className="block truncate text-xs font-normal text-muted-soft">{p.ayuda}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
