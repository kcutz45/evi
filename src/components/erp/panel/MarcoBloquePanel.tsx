/**
 * MarcoBloquePanel.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Envoltorio común para cada bloque del Panel real: título,
 *            enlace único «Ver todo ›» y controles de modo «Ajustar»
 *            (subir, bajar y ocultar, operables con teclado).
 *
 * POR QUÉ EXISTE: Mantiene un ritmo visual uniforme entre los 6 bloques
 *            y concentra la accesibilidad del modo «Ajustar» en un solo
 *            lugar. Solo pinta.
 *
 * DEPENDE DE: lib/cn.ts, lucide-react, next/link
 * USADO EN:   components/erp/panel/*
 * ---------------------------------------------------------------
 */
import { ArrowDown, ArrowUp, ChevronRight, EyeOff } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { SelectorForma, type EleccionForma } from './SelectorForma';

export interface ControlesAjusteBloque {
  ajustando: boolean;
  puedeSubir: boolean;
  puedeBajar: boolean;
  onSubir: () => void;
  onBajar: () => void;
  onOcultar: () => void;
}

interface MarcoBloquePanelProps {
  id?: string;
  titulo: string;
  // Qué se está viendo, en una línea.
  detalle?: string;
  nombreAccesible?: string;
  enlace?: { href: string; texto?: string };
  ajuste?: ControlesAjusteBloque;
  sinCaja?: boolean;
  forma?: EleccionForma;
  children: ReactNode;
}

const BTN_AJUSTE =
  'grid size-11 place-items-center rounded-tile bg-light text-dark ring-1 ring-line transition-colors hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40 lg:size-8';

function BotonesAjuste({ nombre, ajuste }: { nombre: string; ajuste: ControlesAjusteBloque }) {
  if (!ajuste.ajustando) return null;
  return (
    <div className="flex flex-none items-center gap-1" role="group" aria-label={`Ajustar ${nombre}`}>
      <button type="button" onClick={ajuste.onSubir} disabled={!ajuste.puedeSubir} aria-label={`Subir ${nombre}`} className={BTN_AJUSTE}>
        <ArrowUp size={15} aria-hidden />
      </button>
      <button type="button" onClick={ajuste.onBajar} disabled={!ajuste.puedeBajar} aria-label={`Bajar ${nombre}`} className={BTN_AJUSTE}>
        <ArrowDown size={15} aria-hidden />
      </button>
      <button type="button" onClick={ajuste.onOcultar} aria-label={`Ocultar ${nombre}`} className={BTN_AJUSTE}>
        <EyeOff size={15} aria-hidden />
      </button>
    </div>
  );
}

export function MarcoBloquePanel({ id, titulo, detalle, nombreAccesible, enlace, ajuste, forma, sinCaja = false, children }: MarcoBloquePanelProps) {
  const nombre = nombreAccesible ?? titulo;
  const claseBase = sinCaja
    ? 'flex min-w-0 flex-col gap-2'
    : 'flex h-full min-w-0 flex-col gap-4 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line md:p-5';
  return (
    <section id={id} aria-label={nombre} className={cn(claseBase, ajuste?.ajustando && 'ring-1 ring-primary/40', sinCaja && ajuste?.ajustando && 'rounded-card bg-surface/60 p-2.5')}>
      {(!sinCaja || ajuste?.ajustando) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight text-dark md:text-lg">{titulo}</h2>
            {detalle && <p className="text-xs text-muted">{detalle}</p>}
          </div>
          <div className="flex items-center gap-2">
            {enlace && !ajuste?.ajustando && (
              <Link href={enlace.href}
                className="inline-flex min-h-11 items-center gap-0.5 rounded-tile px-2 text-xs font-medium text-muted transition-colors hover:bg-light hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-8">
                {enlace.texto ?? 'Ver todo'} <ChevronRight size={14} aria-hidden />
              </Link>
            )}
            {ajuste && <BotonesAjuste nombre={nombre} ajuste={ajuste} />}
          </div>
        </div>
      )}
      {forma && ajuste?.ajustando && <SelectorForma nombre={nombre} eleccion={forma} />}
      {children}
    </section>
  );
}
