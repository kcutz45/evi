/**
 * TarjetaExistencia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto del inventario como tarjeta: cuánto hay (grande),
 *            una barra contra el mínimo, dónde está, a cuánto se vende y
 *            cuánto vale lo que hay.
 *
 * POR QUÉ EXISTE: En la vista de cuadrícula se recorre el estante con
 *            la vista: lo que se acaba salta por la barra dorada, sin
 *            leer números fila por fila. Toca la tarjeta para el Kardex.
 *
 * USADO EN:   components/erp/inventario/ListaInventario.tsx
 * ---------------------------------------------------------------
 */
import { ChevronRight, Package, Pill, Scale } from 'lucide-react';
import Link from 'next/link';
import { enPlural } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentaciones, nombreBase } from '@/lib/inventario';
import { rutaKardex } from '@/lib/routes';
import type { Existencia, Ubicacion } from '@/types/inventario';
import { BarraExistencia } from './BarraExistencia';
import { AvisosExistencia } from './FilaExistencia';

interface TarjetaExistenciaProps {
  existencia: Existencia;
  ubicaciones: Ubicacion[];
  className?: string;
}

const ICONO = { peso: Scale, medicamento: Pill };

function Pie({ e }: { e: Existencia }) {
  const base = e.producto.presentaciones.find((p) => p.factor === 1);
  return (
    <div className="mt-auto flex items-end justify-between gap-2 border-t border-line pt-3">
      <div className="text-xs font-medium text-muted">
        <p>{base?.precio != null ? `Se vende a ${formatCurrency(base.precio)}` : 'Sin precio'}</p>
        <p>{e.costo > 0 ? `Cuesta ${formatCurrency(e.costo)}` : 'Sin costo'}</p>
      </div>
      <div className="text-right">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Vale</p>
        <p className="font-semibold">{formatCurrency(e.valor)}</p>
      </div>
    </div>
  );
}

export function TarjetaExistencia({ existencia: e, ubicaciones, className }: TarjetaExistenciaProps) {
  const Icon = ICONO[e.producto.tipo as keyof typeof ICONO] ?? Package;
  const base = nombreBase(e.producto).toLowerCase();
  const donde = ubicaciones.map((u) => `${u.nombre} ${e.porUbicacion[u.id] ?? 0}`).join(' · ');
  return (
    <li className={className}>
      <Link href={rutaKardex(e.producto.id)} aria-label={`${e.producto.nombre}: ver movimientos`}
        className="flex h-full flex-col gap-3 rounded-card bg-surface p-4 ring-1 ring-line transition hover:ring-primary">
        <div className="flex items-start gap-3">
          <span className={cn('grid h-12 w-12 flex-none place-items-center rounded-tile', e.bajo ? 'bg-gold-soft text-gold-ink' : 'bg-light text-muted')}>
            <Icon size={22} strokeWidth={1.9} aria-hidden />
          </span>
          <p className="line-clamp-2 min-w-0 flex-1 font-semibold leading-tight">{e.producto.nombre}</p>
          <ChevronRight size={18} className="flex-none text-muted" aria-hidden />
        </div>
        <div>
          <p className={cn('text-3xl font-semibold tracking-tight leading-none', e.total > 0 ? 'text-dark' : 'text-muted-soft')}>
            {e.total} <span className="text-base font-semibold">{enPlural(e.total, base)}</span>
          </p>
          {e.total > 0 && <p className="mt-1 text-xs font-medium text-muted">{enPresentaciones(e.total, e.producto)}</p>}
        </div>
        <BarraExistencia e={e} />
        <p className="text-xs font-normal text-muted">
          {donde}{e.producto.minimo > 0 && ` · mínimo ${e.producto.minimo}`}
        </p>
        <AvisosExistencia e={e} />
        <Pie e={e} />
      </Link>
    </li>
  );
}
