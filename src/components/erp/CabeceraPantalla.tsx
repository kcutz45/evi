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
  volver: { href: string; texto: string };
  Icon: LucideIcon;
  titulo: string;
  frase: string;
  detalle?: string;
  accion?: ReactNode;
  numeros: NumeroCabecera[];
}

function Numero({ n, deslizable }: { n: NumeroCabecera; deslizable: boolean }) {
  const tono = n.alerta
    ? 'bg-gold-soft text-gold-ink ring-gold-dark/25'
    : 'bg-surface text-dark ring-line md:bg-light';
  const base = deslizable ? 'min-w-[7.5rem] shrink-0 snap-start md:min-w-0 md:flex-1 md:basis-[11rem]' : 'min-w-0 flex-1 md:basis-[11rem]';
  const caja = cn('group flex min-h-11 items-center gap-1.5 overflow-hidden rounded-tile px-2.5 py-1.5 text-left ring-1 transition-colors duration-150 md:gap-2.5 md:px-3.5 md:py-2', base, tono);
  const contenido = (
    <>
      <n.Icon size={15} strokeWidth={1.75} className={cn('hidden flex-none motion-safe:transition-transform duration-150 group-hover:scale-105 sm:block', n.alerta ? 'text-gold-dark' : 'text-muted')} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="tabular block whitespace-nowrap text-sm font-semibold leading-tight tracking-tight sm:text-base lg:text-xl">{n.valor}</span>
        <span className={cn('block truncate text-xs font-normal leading-snug', n.alerta ? 'text-gold-ink/80' : 'text-muted')}>{n.texto}</span>
      </span>
    </>
  );
  if (!n.onClick) return <div className={caja}>{contenido}</div>;
  return (
    <button type="button" onClick={n.onClick} className={cn(caja, n.alerta ? 'hover:bg-gold-soft/80' : 'hover:bg-track')}>{contenido}</button>
  );
}

export function CabeceraPantalla({ volver, Icon, titulo, frase, detalle, accion, numeros }: CabeceraPantallaProps) {
  const deslizable = numeros.length >= 4;
  return (
    <header className="flex flex-col gap-2 md:gap-3 md:rounded-card md:bg-surface md:p-4 md:shadow-card md:ring-1 md:ring-line">
      <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:items-start sm:gap-3">
        <div className="min-w-0 flex-1">
          <nav aria-label="Ruta" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted">
            <Link href={volver.href} className="inline-flex -my-2.5 min-h-11 items-center gap-1 transition-colors hover:text-dark lg:my-0 lg:min-h-0">
              <ArrowLeft size={13} strokeWidth={2} aria-hidden /> {volver.texto}
            </Link>
            <span className="text-muted-faint" aria-hidden>/</span>
            <span className="inline-flex items-center gap-1 text-dark">
              <Icon size={13} strokeWidth={1.9} aria-hidden /> {titulo}
            </span>
            {detalle && <span className="text-muted-soft">· {detalle}</span>}
          </nav>
          <h1 className="mt-0.5 text-xl font-semibold leading-tight tracking-tighter text-dark md:text-2xl lg:text-[26px]">{titulo}</h1>
          <p className="mt-0.5 text-xs font-normal text-muted md:text-sm">{frase}</p>
        </div>
        {accion && <div className="w-full sm:w-auto sm:flex-none [&>*]:w-full sm:[&>*]:w-auto">{accion}</div>}
      </div>
      {numeros.length > 0 && (
        <div className={cn(
          'flex gap-1.5 md:flex-wrap md:gap-2.5 md:overflow-visible md:border-t md:border-line md:pb-0 md:pt-3',
          'overflow-x-auto snap-x pb-0.5',
        )}>
          {numeros.map((n) => <Numero key={n.texto} n={n} deslizable={deslizable || numeros.length === 3} />)}
        </div>
      )}
    </header>
  );
}

// Botón principal de la cabecera: negro puro en claro, blanco en oscuro (Vercel).
export const ACCION_CABECERA = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-medium text-fuerte-ink shadow-card transition-colors hover:bg-fuerte-soft lg:h-9 lg:min-h-0';
