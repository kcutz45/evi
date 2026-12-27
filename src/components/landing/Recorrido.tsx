/**
 * Recorrido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Recorrido fijo al bajar: compre, controle, venda y decida.
 *            La escena central se transforma mientras cambian las palabras
 *            y avanza la barra de progreso.
 *
 * POR QUÉ EXISTE: Recoge la estructura de la referencia «POUR / PLAY» del
 *            dueño (objeto central, palabras enormes, poco texto) y cierra
 *            con una onda orgánica hacia el bloque oscuro siguiente.
 *
 * DEPENDE DE: hooks/useEscenaPortada.ts, components/landing/escena/EscenaPortada.tsx,
 *             lib/cn.ts
 * USADO EN:   app/page.tsx
 * ---------------------------------------------------------------
 */

'use client';

import { useEscenaPortada } from '@/hooks/useEscenaPortada';
import { cn } from '@/lib/cn';
import { EscenaPortada } from './escena/EscenaPortada';

interface Paso {
  numero: string;
  area: string;
  verbo: string;
  eco: string;
  texto: string;
}

const PASOS: Paso[] = [
  {
    numero: '01',
    area: 'Compras',
    verbo: 'Compre',
    eco: 'mejor',
    texto: 'EVI le sugiere qué pedir y a qué proveedor, según lo que vende y lo que está por agotarse.',
  },
  {
    numero: '02',
    area: 'Inventario',
    verbo: 'Controle',
    eco: 'todo',
    texto: 'Existencias, lotes y vencimientos al día, en cada bodega y en cada presentación.',
  },
  {
    numero: '03',
    area: 'Punto de venta',
    verbo: 'Venda',
    eco: 'rápido',
    texto: 'Cobre en segundos, al contado o al crédito, e imprima el ticket o envíelo.',
  },
  {
    numero: '04',
    area: 'Reportes',
    verbo: 'Decida',
    eco: 'bien',
    texto: 'Vea cuánto ganó, qué se vende más y en qué horas, sin hacer cuentas.',
  },
];

const FONDOS = ['bg-cielo-palido', 'bg-cielo-claro', 'bg-cielo-palido', 'bg-mint'];
// El eco siempre mantiene contraste legible sobre su fondo.
const ECOS = ['text-cielo', 'text-primary-dark', 'text-cielo', 'text-primary-dark'];
const ANCHO_BARRA = 160;

export function Recorrido() {
  const { seccion, paso, irAPaso } = useEscenaPortada();
  return (
    <section ref={seccion} id="recorrido" className="relative h-[460vh]">
      <div className={cn('sticky top-0 h-dvh overflow-hidden text-noche transition-colors duration-700', FONDOS[paso])}>
        {PASOS.map((p, i) => (
          <Palabras key={p.verbo} {...p} color={ECOS[i] ?? ''} activo={i === paso} anterior={i < paso} />
        ))}
        <EscenaPortada className="pointer-events-none absolute inset-x-0 bottom-4 h-[58%] w-full overflow-visible lg:bottom-0 lg:left-[8vw] lg:h-[86%]" />
        <BarraAvance paso={paso} />
        <PuntosDesktop paso={paso} onElegir={irAPaso} />
        <SelectorMovil paso={paso} onElegir={irAPaso} />
      </div>
      <OndaSalida />
    </section>
  );
}

interface PropsPalabras extends Paso {
  color: string;
  activo: boolean;
  anterior: boolean;
}

function Palabras({ numero, area, verbo, eco, texto, color, activo, anterior }: PropsPalabras) {
  const salida = anterior ? 'motion-safe:-translate-y-10' : 'motion-safe:translate-y-10';
  return (
    <div
      className={cn(
        'absolute inset-0 px-5 pt-20 transition ease-out sm:px-10 lg:px-16 lg:pt-0',
        activo ? 'opacity-100 delay-150 duration-500' : cn('pointer-events-none opacity-0 duration-150', salida),
      )}
    >
      <p className="inline-flex items-center gap-2 rounded-full bg-white/75 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-dark ring-1 ring-noche/10 lg:absolute lg:left-16 lg:top-[13%]">
        <span>{numero}</span>
        <span aria-hidden className="text-noche/30">/</span>
        <span>{area}</span>
      </p>
      <h2 className="mt-3 flex flex-wrap items-baseline gap-x-[0.2em] text-[15.5vw] font-bold leading-[0.86] tracking-tighter sm:text-[12vw] lg:absolute lg:inset-x-16 lg:top-[20%] lg:mt-0 lg:items-start lg:justify-between lg:text-[8.4vw]">
        <span className="text-noche">{verbo}</span>
        <span className={cn('lg:pt-[2em]', color)}>{eco}</span>
      </h2>
      <p className="mt-3 max-w-md text-base text-noche/85 sm:text-lg lg:absolute lg:left-16 lg:top-[46%] lg:mt-0 lg:max-w-[21rem] lg:text-xl">
        {texto}
      </p>
    </div>
  );
}

function BarraAvance({ paso }: { paso: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute bottom-16 left-5 z-10 flex items-center gap-3 sm:left-10 lg:bottom-12 lg:left-16">
      <span className="font-mono text-xs font-semibold text-noche">{PASOS[paso]?.numero}</span>
      <svg viewBox={`0 0 ${ANCHO_BARRA} 4`} className="h-1 w-32 sm:w-40">
        <rect x="0" y="0" width={ANCHO_BARRA} height="4" rx="2" className="fill-noche/15" />
        <rect data-progreso={ANCHO_BARRA} x="0" y="0" width="0" height="4" rx="2" className="fill-noche" />
      </svg>
      <span className="font-mono text-xs text-noche/60">0{PASOS.length}</span>
    </div>
  );
}

function PuntosDesktop({ paso, onElegir }: { paso: number; onElegir: (i: number) => void }) {
  return (
    <nav aria-label="Pasos del recorrido" className="absolute right-6 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-2 lg:flex">
      {PASOS.map((p, i) => (
        <button
          key={p.verbo}
          type="button"
          onClick={() => onElegir(i)}
          aria-label={`Ir a paso ${p.numero}: ${p.area}`}
          aria-current={i === paso ? 'step' : undefined}
          className={cn(
            'w-2.5 rounded-full transition-all duration-300',
            i === paso ? 'h-9 bg-noche' : 'h-2.5 bg-noche/25 hover:bg-noche/50',
          )}
        />
      ))}
    </nav>
  );
}

function SelectorMovil({ paso, onElegir }: { paso: number; onElegir: (i: number) => void }) {
  return (
    <nav aria-label="Pasos del recorrido" className="absolute inset-x-4 bottom-4 z-20 flex justify-center gap-1.5 lg:hidden">
      {PASOS.map((p, i) => (
        <button
          key={p.verbo}
          type="button"
          onClick={() => onElegir(i)}
          aria-current={i === paso ? 'step' : undefined}
          className={cn(
            'rounded-full px-3 py-1.5 font-mono text-[11px] font-semibold transition',
            i === paso ? 'bg-noche text-white' : 'bg-white/70 text-noche/80 hover:bg-white',
          )}
        >
          {p.numero}
        </button>
      ))}
    </nav>
  );
}

function OndaSalida() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-10 leading-none">
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className="block h-12 w-full sm:h-16 lg:h-20">
        <path d="M0 36 C 240 82, 480 0, 720 34 C 960 68, 1200 10, 1440 42 L 1440 80 L 0 80 Z" className="fill-noche" />
      </svg>
    </div>
  );
}
