/**
 * TarjetaRevision.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una tarjeta de la revisión final: qué es, el dato elegido en grande, sus detalles y «Cambiar».
 *
 * POR QUÉ EXISTE: Los renglones de lado a lado escondían el dato y el botón (dueño, 29-dic-2026).
 *
 * DEPENDE DE: lib/cn.ts
 * USADO EN:   TarjetasCompra, RenglonesPedido
 * ---------------------------------------------------------------
 */
import { Pencil, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type DetalleRevision = [etiqueta: string, valor: ReactNode];

interface TarjetaRevisionProps {
  Icon: LucideIcon;
  titulo: string;
  valor: string;
  detalles?: DetalleRevision[];
  // Lo que hay que atender antes de guardar.
  aviso?: ReactNode;
  // Ocupa el alto de las otras dos: evita un hueco al lado.
  alta?: boolean;
  abierto: boolean;
  onAlternar: () => void;
  children: ReactNode;
}

export function TarjetaRevision({ Icon, titulo, valor, detalles = [], aviso, alta, abierto, onAlternar, children }: TarjetaRevisionProps) {
  return (
    <section aria-label={titulo} className={cn('flex min-w-0 flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line', abierto ? 'sm:col-span-2 lg:col-span-1 xl:col-span-2' : alta && 'sm:row-span-2 lg:row-span-1 xl:row-span-2')}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm text-muted"><Icon size={17} className="flex-none text-primary dark:text-dark" aria-hidden /> {titulo}</h2>
        <button type="button" aria-expanded={abierto} aria-label={`${abierto ? 'Cerrar' : 'Cambiar'}: ${titulo}`} onClick={onAlternar}
          className="-my-2 -mr-2 inline-flex min-h-11 flex-none items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark">
          {abierto ? 'Listo' : <><Pencil size={14} aria-hidden /> Cambiar</>}
        </button>
      </div>
      <p className="break-words text-lg font-semibold leading-tight tracking-tight text-dark">{valor}</p>
      {abierto ? <div className="border-t border-line pt-3.5">{children}</div> : detalles.length > 0 && (
        <dl className="flex flex-col gap-1 text-sm">
          {detalles.map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-3"><dt className="flex-none text-muted">{k}</dt><dd className="tabular min-w-0 break-words text-right text-dark">{v}</dd></div>)}
        </dl>
      )}
      {aviso}
    </section>
  );
}
