/**
 * RubrosShowcase.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Escaparate oscuro interactivo con los cuatro rubros de EVI
 *            (abarrotería, farmacia, granos básicos y calzado), fichas
 *            flotantes de profundidad y selector inferior con teclado.
 *
 * POR QUÉ EXISTE: Aporta la atmósfera oscura con capas de la referencia
 *            «ROASTED» del dueño y permite comprobar cómo se adapta EVI a
 *            distintos negocios reales de Guatemala.
 *
 * DEPENDE DE: components/landing/PanelRubro.tsx, lib/rubrosPortada.ts,
 *             lib/cn.ts, lucide-react
 * USADO EN:   app/page.tsx
 * ---------------------------------------------------------------
 */

'use client';

import { useState, type KeyboardEvent } from 'react';
import { Footprints, Pill, Store, Wheat, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { RUBROS_PORTADA, type IdRubro } from '@/lib/rubrosPortada';
import { PanelRubro } from './PanelRubro';

const ICONOS: Record<IdRubro, LucideIcon> = {
  abarroteria: Store,
  farmacia: Pill,
  granos: Wheat,
  calzado: Footprints,
};

const FICHAS_FONDO = [
  { texto: 'Q1,250.00', sub: 'Por cobrar', pos: 'left-[4%] top-[24%] -rotate-6 blur-[1.5px] opacity-45 motion-safe:animate-flota-inversa' },
  { texto: 'Lote A-204', sub: 'Vence 03/2027', pos: 'right-[5%] top-[22%] rotate-6 blur-[1.5px] opacity-45 motion-safe:animate-flota-lenta' },
  { texto: 'Caja cerrada', sub: 'Sin diferencias', pos: 'left-[6%] bottom-[26%] rotate-3 motion-safe:animate-flota' },
  { texto: 'PIN 6 dígitos', sub: 'Acceso por rol', pos: 'right-[6%] bottom-[25%] -rotate-3 motion-safe:animate-flota-inversa' },
];

export function RubrosShowcase() {
  const [activo, setActivo] = useState(0);
  const rubro = RUBROS_PORTADA[activo] ?? RUBROS_PORTADA[0]!;

  const onTecla = (e: KeyboardEvent<HTMLDivElement>) => {
    const total = RUBROS_PORTADA.length;
    if (e.key === 'ArrowRight') setActivo((i) => (i + 1) % total);
    if (e.key === 'ArrowLeft') setActivo((i) => (i - 1 + total) % total);
  };

  return (
    <section id="rubros" className="relative overflow-hidden bg-noche bg-portada-oscura px-5 py-20 text-white sm:px-10 lg:px-16 lg:py-28">
      <FichasFlotantes />
      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="text-center">
          <span className="inline-flex items-center rounded-full bg-white/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-cielo-claro ring-1 ring-white/15">
            Hecho para Guatemala
          </span>
          <h2 className="mt-4 text-4xl font-bold leading-[0.94] tracking-tighter sm:text-6xl lg:text-7xl">
            Un sistema para su rubro<span className="text-mint">.</span>
          </h2>
        </div>

        <div className="relative mt-12 lg:mt-16">
          <p
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -top-8 select-none text-center text-[15vw] font-bold leading-none tracking-tighter text-white/[0.04] sm:text-[13vw] lg:-top-14 lg:text-[128px]"
          >
            {rubro.palabraFondo}
          </p>
          <PanelRubro rubro={rubro} />
        </div>

        <DockRubros activo={activo} onElegir={setActivo} onTecla={onTecla} />
      </div>
    </section>
  );
}

function FichasFlotantes() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden lg:block">
      {FICHAS_FONDO.map((f) => (
        <div key={f.texto} className={cn('absolute flex flex-col rounded-card bg-white/10 px-4 py-2.5 ring-1 ring-white/15 backdrop-blur-md', f.pos)}>
          <span className="tabular text-sm font-semibold text-white">{f.texto}</span>
          <span className="text-[11px] text-cielo-claro/80">{f.sub}</span>
        </div>
      ))}
    </div>
  );
}

function DockRubros({ activo, onElegir, onTecla }: { activo: number; onElegir: (i: number) => void; onTecla: (e: KeyboardEvent<HTMLDivElement>) => void }) {
  return (
    <div className="mx-auto mt-8 max-w-4xl">
      <div role="tablist" aria-label="Rubros que atiende EVI" onKeyDown={onTecla} className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {RUBROS_PORTADA.map((item, i) => {
          const Icono = ICONOS[item.id];
          const seleccionado = i === activo;
          return (
            <button
              key={item.id}
              id={`tab-rubro-${item.id}`}
              type="button"
              role="tab"
              aria-selected={seleccionado}
              aria-controls={`panel-rubro-${item.id}`}
              onClick={() => onElegir(i)}
              className={cn(
                'flex items-center gap-2.5 rounded-card px-4 py-3 text-left transition',
                seleccionado
                  ? 'bg-white text-noche shadow-float'
                  : 'bg-white/[0.06] text-white/80 ring-1 ring-white/10 hover:bg-white/10 hover:text-white',
              )}
            >
              <Icono className={cn('size-4 shrink-0', seleccionado ? 'text-primary-dark' : 'text-cielo-claro')} aria-hidden />
              <span className="truncate text-sm font-semibold">{item.nombre}</span>
            </button>
          );
        })}
      </div>
      <div aria-hidden className="mt-4 flex justify-center gap-2">
        {RUBROS_PORTADA.map((item, i) => (
          <span key={item.id} className={cn('h-1.5 rounded-full transition-all duration-300', i === activo ? 'w-8 bg-mint' : 'w-2 bg-white/25')} />
        ))}
      </div>
    </div>
  );
}
