/**
 * TarjetaRevision.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una tarjeta de la revisión final: qué es, el dato elegido en grande, sus detalles y «Cambiar».
 *
 * POR QUÉ EXISTE: Los renglones de lado a lado escondían el dato y el botón. El cambio se hace en un
 *            panel aparte: al abrirse aquí mismo, la tarjeta movía a las demás (dueño, 29-dic-2026).
 *
 * DEPENDE DE: ui/Hoja.tsx, lib/cn.ts
 * USADO EN:   TarjetasCompra, RenglonesPedido
 * ---------------------------------------------------------------
 */
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Hoja } from '@/components/ui/Hoja';
import { cn } from '@/lib/cn';

export type DetalleRevision = [etiqueta: string, valor: ReactNode];

interface TarjetaRevisionProps {
  Icon: LucideIcon;
  titulo: string;
  valor: string;
  detalles?: DetalleRevision[];
  // Lo que hay que atender antes de guardar.
  aviso?: ReactNode;
  // Falta elegirlo: el dato se resalta.
  pendiente?: boolean;
  // Ocupa el alto de las otras dos: evita un hueco al lado.
  alta?: boolean;
  abierto: boolean;
  onAlternar: () => void;
  children: ReactNode;
}

function Editor({ titulo, aviso, onAlternar, children }: Pick<TarjetaRevisionProps, 'titulo' | 'aviso' | 'onAlternar' | 'children'>) {
  return (
    <Hoja lateral titulo={titulo} onCerrar={onAlternar} onEnviar={onAlternar}>
      {children}
      {aviso}
      <button type="submit" className="min-h-12 w-full rounded-tile bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface md:mt-auto">Listo</button>
    </Hoja>
  );
}

export function TarjetaRevision({ Icon, titulo, valor, detalles = [], aviso, pendiente, alta, abierto, onAlternar, children }: TarjetaRevisionProps) {
  return (
    <section aria-label={titulo} className={cn('flex min-w-0 flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line', alta && 'sm:row-span-2 lg:row-span-1 xl:row-span-2 2xl:row-span-1')}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm text-muted"><Icon size={17} className="flex-none text-primary" aria-hidden /> {titulo}</h2>
        <button type="button" aria-haspopup="dialog" aria-label={`Cambiar: ${titulo}`} onClick={onAlternar}
          className="-my-2 -mr-2 inline-flex min-h-11 flex-none items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Cambiar</button>
      </div>
      <p className={cn('break-words text-lg font-semibold leading-tight tracking-tight', pendiente ? 'text-gold-ink' : 'text-dark')}>{valor}</p>
      {detalles.length > 0 && (
        <dl className="flex flex-col gap-1 text-sm">
          {detalles.map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-3"><dt className="flex-none text-muted">{k}</dt><dd className="tabular min-w-0 break-words text-right text-dark">{v}</dd></div>)}
        </dl>
      )}
      {aviso}
      {abierto && <Editor titulo={titulo} aviso={aviso} onAlternar={onAlternar}>{children}</Editor>}
    </section>
  );
}
