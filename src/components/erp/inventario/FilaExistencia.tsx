/**
 * FilaExistencia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto en Inventario (vista de lista): cuánto hay,
 *            dónde, contra el mínimo, a qué costo y precio, cuánto vale
 *            y sus avisos (bajo el mínimo, sin costo, vence).
 *
 * POR QUÉ EXISTE: Fase 3. En PC la fila usa todo el ancho en columnas
 *            (antes quedaba un hueco en medio); en el celular se apila.
 *            Solo pinta; los números vienen de lib/inventario.ts.
 *
 * USADO EN:   components/erp/inventario/ListaInventario.tsx
 * ---------------------------------------------------------------
 */
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/Badge';
import { enPlural } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentaciones, nombreBase } from '@/lib/inventario';
import { rutaProducto } from '@/lib/routes';
import type { Existencia, Ubicacion } from '@/types/inventario';
import { BarraExistencia } from './BarraExistencia';

interface FilaExistenciaProps {
  existencia: Existencia;
  ubicaciones: Ubicacion[];
  className?: string;
}

// "2026-12-24" → "24/12/2026"
export const fechaCorta = (iso: string) => iso.split('-').reverse().join('/');

export function AvisosExistencia({ e }: { e: Existencia }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {e.total <= 0 && e.producto.minimo > 0 && <Badge tone="gold">Agotado</Badge>}
      {e.bajo && e.total > 0 && <Badge tone="gold">Bajo el mínimo ({e.producto.minimo})</Badge>}
      {e.total > 0 && e.costo === 0 && <Badge tone="neutral">Sin costo</Badge>}
      {e.vence && <Badge tone="primary">Vence {fechaCorta(e.vence)}</Badge>}
    </div>
  );
}

// Celda con su título pequeño (en PC hace de encabezado de columna).
function Celda({ titulo, children, className }: { titulo: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('min-w-0', className)}>
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{titulo}</p>
      <div className="text-sm font-medium">{children}</div>
    </div>
  );
}

export function FilaExistencia({ existencia: e, ubicaciones, className }: FilaExistenciaProps) {
  const base = nombreBase(e.producto).toLowerCase();
  const precio = e.producto.presentaciones.find((p) => p.factor === 1)?.precio ?? null;
  return (
    <li className={className}>
      <Link href={rutaProducto(e.producto.id)} aria-label={`${e.producto.nombre}: ver producto`}
        className="grid grid-cols-2 items-center gap-x-4 gap-y-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line transition-colors hover:ring-fuerte/30 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_9.5rem]">
        <div className="col-span-2 flex min-w-0 flex-col gap-1 lg:col-span-1">
          <p className="truncate font-semibold tracking-tight text-dark">{e.producto.nombre}</p>
          <p className={cn('tabular text-sm font-medium', e.total > 0 ? 'text-dark' : 'text-muted-soft')}>
            {e.total.toLocaleString('en-US')} {enPlural(e.total, base)}{e.total > 0 && <span className="font-normal text-muted"> · {enPresentaciones(e.total, e.producto)}</span>}
          </p>
          <AvisosExistencia e={e} />
        </div>
        <Celda titulo="Dónde" className="tabular">
          {ubicaciones.map((u) => (
            <span key={u.id} className="flex min-w-0 items-baseline justify-between gap-2">
              <span className="truncate">{u.nombre}</span>
              <b className="shrink-0 font-semibold text-dark">{(e.porUbicacion[u.id] ?? 0).toLocaleString('en-US')}</b>
            </span>
          ))}
        </Celda>
        <Celda titulo={e.producto.minimo > 0 ? `Mínimo ${e.producto.minimo}` : 'Sin mínimo'}>
          <BarraExistencia e={e} />
        </Celda>
        <Celda titulo={`Costo / ${base}`} className="tabular">{e.costo > 0 ? formatCurrency(e.costo) : <span className="text-muted">Sin costo</span>}</Celda>
        <Celda titulo={`Precio / ${base}`} className="tabular">{precio !== null ? formatCurrency(precio) : <span className="text-muted">Sin precio</span>}</Celda>
        <div className="flex min-w-0 items-center justify-end gap-1.5 text-right sm:gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Vale</p>
            <p className="tabular whitespace-nowrap text-sm font-semibold tracking-tight text-dark min-[360px]:text-base lg:text-lg">{formatCurrency(e.valor)}</p>
          </div>
          <ChevronRight size={17} className="flex-none text-muted-soft" aria-hidden />
        </div>
      </Link>
    </li>
  );
}
