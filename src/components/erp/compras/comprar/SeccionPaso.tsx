/**
 * SeccionPaso.tsx
 *
 * PROPÓSITO:  Tarjeta con número y pregunta («1 ¿A quién le compra?») que envuelve
 *             cada parte de Armar la compra.
 * POR QUÉ EXISTE: El dueño no entendía por dónde empezar (26-dic-2026): los números
 *             marcan el orden y el visto indica lo que ya está completo.
 * DEPENDE DE: lib/cn.ts
 * USADO EN:   PasoArmarCompra.tsx, PasosInicio.tsx
 */
import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function TituloPaso({ numero, titulo, listo }: { numero: number; titulo: string; listo: boolean }) {
  return (
    <h2 className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-dark">
      <span className={cn('tabular grid size-7 flex-none place-items-center rounded-full text-sm', listo ? 'bg-mint text-mint-ink' : 'bg-primary text-white')}>
        {listo ? <Check size={16} strokeWidth={2.5} aria-label="Completo" /> : numero}
      </span>
      {titulo}
    </h2>
  );
}

// Ya elegido: una sola línea con la respuesta (dueño, 26-dic-2026).
function PasoCerrado({ titulo, valor, detalle, onCambiar }: { titulo: string; valor: string; detalle?: string; onCambiar: () => void }) {
  return (
    <section aria-label={titulo} className="flex min-w-0 items-center gap-2.5 rounded-sheet bg-surface py-1.5 pl-3.5 pr-1.5 shadow-card ring-1 ring-line">
      <span className="grid size-6 flex-none place-items-center rounded-full bg-mint text-mint-ink"><Check size={14} strokeWidth={2.5} aria-label="Completo" /></span>
      <p className="min-w-0 flex-1 truncate text-sm font-semibold text-dark">{valor}{detalle && <span className="font-normal text-muted"> · {detalle}</span>}</p>
      <button type="button" onClick={onCambiar} aria-label={`Cambiar: ${titulo}`}
        className="inline-flex min-h-11 flex-none items-center rounded-tile px-3 text-sm font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark lg:min-h-9">Cambiar</button>
    </section>
  );
}

interface SeccionPasoProps {
  numero: number;
  titulo: string;
  listo: boolean;
  // Con respuesta, el paso se cierra en una línea.
  cerrado?: { valor: string; detalle?: string; onCambiar: () => void } | null;
  children: ReactNode;
}

export function SeccionPaso({ numero, titulo, listo, cerrado, children }: SeccionPasoProps) {
  if (cerrado) return <PasoCerrado titulo={titulo} {...cerrado} />;
  return (
    <section aria-label={titulo} className="flex min-w-0 flex-col gap-3.5 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line md:p-5">
      <TituloPaso numero={numero} titulo={titulo} listo={listo} />
      {children}
    </section>
  );
}
