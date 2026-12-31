/**
 * CabeceraPantalla.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cabecera compacta de una pantalla del ERP: miga de pan,
 *            título h1, frase corta, acción principal y franja de cifras.
 *
 * POR QUÉ EXISTE: Agrupa navegación, título, CTA y KPIs en un bloque
 *            compacto. En ronda 16 (punto 86), las cifras en celular van
 *            en una sola franja horizontal compacta/deslizable en vez de
 *            apilarse ocupando media pantalla.
 *
 * USADO EN:   Pantallas principales del ERP (Compras, Clientes, Caja,
 *             En ruta, Recomendación, Movimientos, Pendientes, Miembros).
 * ---------------------------------------------------------------
 */
import { ArrowLeft, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface NumeroCabecera {
  Icon: LucideIcon;
  valor: string;
  texto: string;
  // Dorado: algo que atender (atrasados, vencido, papeles).
  alerta?: boolean;
  // Sin acción es solo un dato: no se pinta como botón.
  onClick?: () => void;
}

interface CabeceraPantallaProps {
  // Sin volver: quien no puede abrir la pantalla de arriba.
  volver?: { href: string; texto: string };
  Icon: LucideIcon;
  titulo: string;
  frase: string;
  detalle?: string;
  accion?: ReactNode;
  numeros: NumeroCabecera[];
}

function Numero({ n, deslizable }: { n: NumeroCabecera; deslizable: boolean }) {
  const caja = cn('flex min-h-[4.25rem] items-center gap-3 rounded-sheet bg-surface px-3.5 py-3 text-left shadow-card ring-1 md:min-w-0 md:flex-1 md:basis-[12rem] md:px-4',
    n.alerta ? 'ring-gold-dark/40' : 'ring-line', deslizable ? 'min-w-[9rem] shrink-0 snap-start' : 'min-w-0 flex-1');
  const contenido = (
    <>
      <span className={cn('hidden size-10 flex-none place-items-center rounded-full md:grid', n.alerta ? 'bg-gold-soft text-gold-ink' : 'bg-primary-soft text-primary dark:text-dark')}><n.Icon size={18} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="tabular block whitespace-nowrap text-lg font-semibold leading-tight tracking-tight text-dark lg:text-xl">{n.valor}</span>
        <span className={cn('block text-xs leading-snug', n.alerta ? 'font-medium text-gold-ink' : 'text-muted')}>{n.texto}</span>
      </span>
    </>
  );
  if (!n.onClick) return <div className={caja}>{contenido}</div>;
  return <button type="button" onClick={n.onClick} className={cn(caja, 'transition-shadow hover:shadow-float focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary')}>{contenido}</button>;
}

export function CabeceraPantalla({ volver, titulo, frase, detalle, accion, numeros }: CabeceraPantallaProps) {
  const deslizable = numeros.length >= 3;
  return (
    <header className="flex flex-col gap-3 md:gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          {volver && <Link href={volver.href} className="-my-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-dark lg:my-0 lg:min-h-0">
            <ArrowLeft size={15} aria-hidden /> {volver.texto}
          </Link>}
          <h1 className="break-words text-2xl font-semibold leading-tight tracking-tight text-dark">{titulo}{detalle && <span className="text-base font-medium text-muted"> · {detalle}</span>}</h1>
          {frase && <p className="mt-0.5 text-sm text-muted">{frase}</p>}
        </div>
        {accion && <div className="w-full sm:w-auto sm:flex-none [&>*]:w-full sm:[&>*]:w-auto">{accion}</div>}
      </div>
      {numeros.length > 0 && (
        <div className="sin-barra flex snap-x gap-2.5 overflow-x-auto p-px pb-1 md:flex-wrap md:gap-3 md:overflow-visible">
          {numeros.map((n) => <Numero key={n.texto} n={n} deslizable={deslizable} />)}
        </div>
      )}
    </header>
  );
}

// Botón principal de la cabecera, en el azul de marca.
export const ACCION_CABECERA = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-medium text-fuerte-ink shadow-card transition-colors hover:bg-fuerte-soft lg:h-9 lg:min-h-0';
