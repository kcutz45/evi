/**
 * TarjetaExistencia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto del inventario en vista de cuadrícula: total
 *            con separador de miles, equivalencia sin duplicar, estado
 *            claro contra el mínimo, detalle por sede y montos.
 *
 * POR QUÉ EXISTE: Reemplaza la barra sin texto por pastilla clara
 *            («Bajo: faltan N», «Agotado», «Al día») y unifica formato
 *            numérico y equivalencias con la vista de lista.
 *
 * DEPENDE DE: components/ui/Badge.tsx, lib/listaExistenciasVisual.ts,
 *             lib/formatCurrency.ts, lib/inventario.ts, lib/routes.ts
 * USADO EN:   components/erp/inventario/ListaInventario.tsx
 * ---------------------------------------------------------------
 */
import { ChevronRight, Package, Pill, Scale } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { useVeCostos } from '@/hooks/useVeCostos';
import { enPlural } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { nombreBase, textoExistencia } from '@/lib/inventario';
import { estadoMinimo } from '@/lib/listaExistenciasVisual';
import { rutaProducto } from '@/lib/routes';
import type { Existencia, Ubicacion } from '@/types/inventario';
import { AvisosExtraExistencia } from './lista/ComunExistencias';

interface TarjetaExistenciaProps {
  existencia: Existencia;
  ubicaciones: Ubicacion[];
  className?: string;
}

const ICONO = { peso: Scale, medicamento: Pill };

function Pie({ e }: { e: Existencia }) {
  const veCostos = useVeCostos();
  const base = e.producto.presentaciones.find((p) => p.factor === 1);
  return (
    <div className="mt-auto flex items-end justify-between gap-2 border-t border-line pt-3">
      <div className="tabular text-xs font-medium text-muted">
        <p>{base?.precio != null ? `Se vende a ${formatCurrency(base.precio)}` : 'Sin precio'}</p>
        {veCostos && <p>{e.costo > 0 ? `Cuesta ${formatCurrency(e.costo)}` : 'Sin costo'}</p>}
      </div>
      {veCostos && (
        <div className="text-right">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Vale</p>
          <p className="tabular font-semibold">{formatCurrency(e.valor)}</p>
        </div>
      )}
    </div>
  );
}

export function TarjetaExistencia({ existencia: e, ubicaciones, className }: TarjetaExistenciaProps) {
  const Icon = ICONO[e.producto.tipo as keyof typeof ICONO] ?? Package;
  const base = nombreBase(e.producto).toLowerCase();
  const estado = estadoMinimo(e);
  const textoTotal = textoExistencia(e.total, e.producto);
  const donde = ubicaciones.map((u) => `${u.nombre} ${(e.porUbicacion[u.id] ?? 0).toLocaleString('en-US')}`).join(' · ');

  return (
    <li className={cn('min-w-0 overflow-hidden', className)}>
      <Link href={rutaProducto(e.producto.id)} aria-label={`${e.producto.nombre}: ver producto`}
        className="flex h-full flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line transition hover:ring-primary">
        <div className="flex items-start gap-3">
          <span className={cn('grid h-12 w-12 flex-none place-items-center rounded-tile', e.bajo ? 'bg-gold-soft text-gold-ink' : 'bg-light text-muted')}>
            <Icon size={22} strokeWidth={1.9} aria-hidden />
          </span>
          <p className="line-clamp-2 min-w-0 flex-1 font-semibold leading-tight">{e.producto.nombre}</p>
          <ChevronRight size={18} className="flex-none text-muted" aria-hidden />
        </div>
        <div>
          <p className={cn('tabular text-3xl font-semibold leading-none tracking-tight', e.total > 0 ? 'text-dark' : 'text-muted-soft')}>
            {e.total.toLocaleString('en-US')} <span className="text-base font-semibold">{enPlural(e.total, base)}</span>
          </p>
          {textoTotal.equivalencia && <p className="mt-1 text-xs font-medium text-muted">{textoTotal.equivalencia}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={estado.tono}>{estado.etiqueta}</Badge>
          {estado.detalle && <span className="tabular text-xs font-medium text-muted">{estado.detalle}</span>}
        </div>
        <p className="text-xs font-normal text-muted">{donde}</p>
        <AvisosExtraExistencia e={e} />
        <Pie e={e} />
      </Link>
    </li>
  );
}
