/**
 * CabeceraPantalla.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cabecera editorial estilo Apple/Vercel de una pantalla del
 *            ERP: miga de pan arriba, título h1 protagonista, subtítulo,
 *            acción principal y franja de indicadores tabulares.
 *
 * POR QUÉ EXISTE: Agrupa navegación, título, CTA y KPIs en un bloque
 *            compacto con jerarquía tipográfica clara (h1 siempre mayor
 *            que el subtítulo y las etiquetas). Solo pinta.
 *
 * USADO EN:   components/erp/compras/pedidos/CalendarioPedidos.tsx,
 *             components/erp/compras/ListaFacturas.tsx,
 *             components/erp/caja/turno/PantallaCaja.tsx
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
  onClick: () => void;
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

function Numero({ n, anchoTotal }: { n: NumeroCabecera; anchoTotal: boolean }) {
  return (
    <button type="button" onClick={n.onClick} className={cn(
      'flex min-h-11 min-w-0 items-center gap-2 overflow-hidden rounded-tile px-3 py-2 text-left ring-1 transition-colors md:flex-1 md:basis-[11.5rem] md:gap-3 md:px-3.5 md:py-2.5',
      anchoTotal && 'min-[360px]:col-span-2 md:col-span-1',
      n.alerta
        ? 'bg-gold-soft text-gold-ink ring-gold-dark/25 hover:bg-gold-soft/80'
        : 'bg-surface text-dark ring-line hover:bg-track md:bg-light',
    )}>
      <n.Icon size={16} strokeWidth={1.75} className={cn('flex-none', n.alerta ? 'text-gold-dark' : 'text-muted')} aria-hidden />
      <span className="min-w-0">
        <span className="tabular block whitespace-nowrap text-base font-semibold leading-tight tracking-tight sm:text-lg lg:text-xl">{n.valor}</span>
        <span className={cn('line-clamp-2 text-xs font-normal leading-snug', n.alerta ? 'text-gold-ink/80' : 'text-muted')}>{n.texto}</span>
      </span>
    </button>
  );
}

export function CabeceraPantalla({ volver, Icon, titulo, frase, detalle, accion, numeros }: CabeceraPantallaProps) {
  return (
    <header className="flex flex-col gap-2.5 md:gap-3.5 md:rounded-card md:bg-surface md:p-5 md:shadow-card md:ring-1 md:ring-line">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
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
          <h1 className="mt-1 text-xl font-semibold leading-tight tracking-tighter text-dark md:text-2xl lg:text-[28px]">{titulo}</h1>
          <p className="mt-0.5 text-xs font-normal text-muted md:text-sm">{frase}</p>
        </div>
        {accion && <div className="w-full sm:w-auto sm:flex-none [&>*]:w-full sm:[&>*]:w-auto">{accion}</div>}
      </div>
      {numeros.length > 0 && (
        <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 md:flex md:flex-wrap md:gap-2.5 md:border-t md:border-line md:pt-3.5">
          {numeros.map((n, i) => <Numero key={n.texto} n={n} anchoTotal={numeros.length === 3 && i === 2} />)}
        </div>
      )}
    </header>
  );
}

// Botón principal de la cabecera: negro puro en claro, blanco en oscuro (Vercel).
export const ACCION_CABECERA = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-medium text-fuerte-ink shadow-card transition-colors hover:bg-fuerte-soft lg:h-10 lg:min-h-0';
