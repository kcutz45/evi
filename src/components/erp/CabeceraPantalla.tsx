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

function Numero({ n }: { n: NumeroCabecera }) {
  return (
    <button type="button" onClick={n.onClick} className={cn(
      'flex min-w-0 flex-1 basis-[9rem] items-center gap-2 rounded-tile px-3 sm:gap-3 sm:px-3.5 py-2.5 text-left ring-1 transition-colors',
      n.alerta
        ? 'bg-gold-soft text-gold-ink ring-gold-dark/25 hover:bg-gold-soft/80'
        : 'bg-light text-dark ring-line hover:bg-track',
    )}>
      <n.Icon size={16} strokeWidth={1.75} className={cn('flex-none', n.alerta ? 'text-gold-dark' : 'text-muted')} aria-hidden />
      <span className="min-w-0">
        <span className="tabular block whitespace-nowrap text-base font-semibold leading-tight tracking-tight sm:text-xl">{n.valor}</span>
        <span className={cn('block text-xs font-normal leading-snug', n.alerta ? 'text-gold-ink/80' : 'text-muted')}>{n.texto}</span>
      </span>
    </button>
  );
}

export function CabeceraPantalla({ volver, Icon, titulo, frase, detalle, accion, numeros }: CabeceraPantallaProps) {
  return (
    <header className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-card ring-1 ring-line md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-[14rem] flex-1">
          <nav aria-label="Ruta" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted">
            <Link href={volver.href} className="inline-flex -my-2.5 min-h-11 items-center gap-1 transition-colors hover:text-dark md:my-0 md:min-h-0">
              <ArrowLeft size={13} strokeWidth={2} aria-hidden /> {volver.texto}
            </Link>
            <span className="text-muted-faint" aria-hidden>/</span>
            <span className="inline-flex items-center gap-1 text-dark">
              <Icon size={13} strokeWidth={1.9} aria-hidden /> {titulo}
            </span>
            {detalle && <span className="text-muted-soft">· {detalle}</span>}
          </nav>
          <h1 className="mt-1.5 text-2xl font-semibold leading-tight tracking-tighter text-dark md:text-[28px]">{titulo}</h1>
          <p className="mt-0.5 text-sm font-normal text-muted">{frase}</p>
        </div>
        {accion && <div className="flex-none">{accion}</div>}
      </div>
      {numeros.length > 0 && (
        <div className="flex flex-wrap gap-2.5 border-t border-line pt-4">
          {numeros.map((n) => <Numero key={n.texto} n={n} />)}
        </div>
      )}
    </header>
  );
}

// Botón principal de la cabecera: negro puro en claro, blanco en oscuro (Vercel).
export const ACCION_CABECERA = 'inline-flex min-h-11 items-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-medium text-fuerte-ink shadow-card transition-colors hover:bg-fuerte-soft md:h-10 md:min-h-0';
