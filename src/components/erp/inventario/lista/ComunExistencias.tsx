/**
 * ComunExistencias.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Piezas compartidas de las propuestas de Existencias:
 *            avisos (variantes, sin costo, vencimiento), celdas enlace
 *            de tabla y tarjeta móvil compacta sin rótulos repetidos.
 *
 * POR QUÉ EXISTE: Mantiene cada propuesta por debajo de 160 líneas y
 *            garantiza consistencia visual en escritorio y celular.
 *
 * DEPENDE DE: components/ui/Badge.tsx, lib/formatCurrency.ts,
 *             lib/listaExistenciasVisual.ts, lib/inventario.ts
 * USADO EN:   PropuestaExistenciasMatriz.tsx, TarjetaExistencia.tsx
 * ---------------------------------------------------------------
 */
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { useVeCostos } from '@/hooks/useVeCostos';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { nombreBase, textoExistencia } from '@/lib/inventario';
import { estadoMinimo } from '@/lib/listaExistenciasVisual';
import type { Existencia, Ubicacion } from '@/types/inventario';

const fechaCorta = (iso: string) => iso.split('-').reverse().join('/');

export function AvisosExtraExistencia({ e }: { e: Existencia }) {
  const sinCosto = useVeCostos() && e.total > 0 && e.costo === 0;
  const tieneVariantes = e.producto.sabores.length > 1;
  if (!sinCosto && !tieneVariantes && !e.vence) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {tieneVariantes && <Badge tone="neutral">{e.producto.sabores.length} variantes</Badge>}
      {sinCosto && <Badge tone="gold">Sin costo</Badge>}
      {e.vence && <Badge tone="primary">Vence {fechaCorta(e.vence)}</Badge>}
    </div>
  );
}

interface CeldaTablaProps {
  href: string;
  alinear?: 'left' | 'right';
  fija?: boolean;
  separador?: boolean;
  claseExtra?: string;
  tabulable?: boolean;
  ariaLabel?: string;
  children: ReactNode;
}

export function CeldaTablaExistencia({
  href,
  alinear = 'left',
  fija = false,
  separador = false,
  claseExtra,
  tabulable = false,
  ariaLabel,
  children,
}: CeldaTablaProps) {
  return (
    <td
      className={cn(
        'p-0 align-middle transition-colors',
        separador && 'border-l border-line',
        fija
          ? 'sticky left-0 z-10 min-w-[14rem] max-w-[19rem] bg-surface shadow-[2px_0_0_0_var(--color-line)] group-hover:bg-light'
          : 'group-hover:bg-light/60',
      )}
    >
      <Link
        href={href}
        tabIndex={tabulable ? 0 : -1}
        aria-label={ariaLabel}
        aria-hidden={!tabulable || undefined}
        className={cn(
          'block px-3 py-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
          alinear === 'right' && 'text-right',
          claseExtra,
        )}
      >
        {children}
      </Link>
    </td>
  );
}

function PieTarjetaMovil({ e, base, precio }: { e: Existencia; base: string; precio: number | null }) {
  const veCostos = useVeCostos();
  const textoCosto = e.costo > 0 ? formatCurrency(e.costo) : e.total > 0 ? 'Sin costo' : '—';
  return (
    <div className={cn('grid gap-2 border-t border-line pt-2 text-xs', veCostos && 'grid-cols-3')}>
      {veCostos && (
        <div className="min-w-0">
          <p className="text-muted">Costo / {base}</p>
          <p className={cn('tabular truncate font-semibold', e.costo <= 0 && e.total > 0 ? 'text-gold-ink' : 'text-dark')}>{textoCosto}</p>
        </div>
      )}
      <div className="min-w-0">
        <p className="text-muted">Precio / {base}</p>
        <p className="tabular truncate font-semibold text-dark">{precio !== null ? formatCurrency(precio) : 'Sin precio'}</p>
      </div>
      {veCostos && (
        <div className="min-w-0 text-right">
          <p className="text-muted">Valor</p>
          <p className="tabular truncate font-semibold text-dark">{formatCurrency(e.valor)}</p>
        </div>
      )}
    </div>
  );
}

export function TarjetaMovilExistencia({ e, ubicaciones, href }: { e: Existencia; ubicaciones: Ubicacion[]; href: string }) {
  const base = nombreBase(e.producto).toLowerCase();
  const precio = e.producto.presentaciones.find((p) => p.factor === 1)?.precio ?? null;
  const estado = estadoMinimo(e);
  const textoTotal = textoExistencia(e.total, e.producto);

  return (
    <li className="min-w-0 overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line transition-colors hover:ring-primary">
      <Link href={href} className="flex flex-col gap-2.5 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm font-semibold leading-snug text-dark">{e.producto.nombre}</p>
            <p className={cn('tabular mt-0.5 text-sm font-semibold', e.total > 0 ? 'text-dark' : 'text-muted-soft')}>
              {textoTotal.principal}
            </p>
            {textoTotal.equivalencia && <p className="text-xs text-muted">{textoTotal.equivalencia}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Badge tone={estado.tono}>{estado.etiqueta}</Badge>
            <ChevronRight size={16} className="text-muted-soft" aria-hidden />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {ubicaciones.map((u) => (
            <span key={u.id} className="tabular rounded-tile bg-light px-2.5 py-1 text-muted">
              {u.nombre}: <strong className="font-semibold text-dark">{(e.porUbicacion[u.id] ?? 0).toLocaleString('en-US')}</strong>
            </span>
          ))}
        </div>
        <AvisosExtraExistencia e={e} />
        <PieTarjetaMovil e={e} base={base} precio={precio} />
      </Link>
    </li>
  );
}
