/**
 * ComunProductos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Piezas compartidas por las listas de productos: ícono
 *            del tipo de producto, avisos compactos, botón de archivar
 *            y tabla expandible de presentaciones y variantes.
 *
 * POR QUÉ EXISTE: Evita duplicar entre la vista real de /productos y
 *            la lista de Productos (propuesta A, elegida en la ronda 13).
 *
 * DEPENDE DE: components/ui/Badge.tsx, lib/formatCurrency.ts,
 *             lib/listaProductosVisual.ts, types/catalogo.ts
 * USADO EN:   components/erp/productos/FilaProducto.tsx y
 *             components/erp/productos/lista/*
 * ---------------------------------------------------------------
 */
'use client';

import { enPlural } from '@/lib/catalogo';
import { Archive, ArchiveRestore, Package, Pill, Scale, Wrench, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { normalizarNombrePresentacion, ordenPresentaciones } from '@/lib/listaProductosVisual';
import type { PresentacionProducto, Producto, TipoProductoFila } from '@/types/catalogo';

export const ICONO_TIPO_PRODUCTO: Partial<Record<TipoProductoFila, LucideIcon>> = {
  peso: Scale,
  medicamento: Pill,
  servicio: Wrench,
};

export function IconoProducto({ tipo, grande = false }: { tipo: TipoProductoFila; grande?: boolean }) {
  const Icon = ICONO_TIPO_PRODUCTO[tipo] ?? Package;
  return (
    <span className={cn('grid flex-none place-items-center rounded-tile bg-light text-muted', grande ? 'h-12 w-12' : 'h-10 w-10')}>
      <Icon size={grande ? 21 : 19} strokeWidth={1.9} aria-hidden />
    </span>
  );
}

export function AvisosProducto({ producto }: { producto: Producto }) {
  const sinPrecio = producto.presentaciones.some((p) => p.precio === null);
  const sinCodigo = producto.tipo !== 'servicio' && producto.presentaciones.every((p) => p.codigos.length === 0);
  return (
    <>
      {producto.archivado && <Badge tone="neutral">Archivado</Badge>}
      {!producto.archivado && producto.presentaciones.every((p) => !p.vendible) && <Badge tone="gold">No disponible</Badge>}
      {producto.receta && <Badge tone="primary">Receta</Badge>}
      {producto.sabores.length > 1 && <Badge tone="neutral">{producto.sabores.length} variantes</Badge>}
      {sinPrecio && <Badge tone="gold">Sin precio</Badge>}
      {sinCodigo && <Badge tone="neutral">Sin código</Badge>}
    </>
  );
}

export function BotonArchivarProducto({ producto, onArchivar }: { producto: Producto; onArchivar: (a: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onArchivar(!producto.archivado)}
      aria-label={producto.archivado ? `Recuperar ${producto.nombre}` : `Archivar ${producto.nombre}`}
      className="grid h-11 w-11 flex-none place-items-center rounded-tile text-muted transition-colors hover:bg-light hover:text-dark lg:h-10 lg:w-10"
    >
      {producto.archivado ? <ArchiveRestore size={18} aria-hidden /> : <Archive size={18} aria-hidden />}
    </button>
  );
}

export function textoFactorPresentacion(p: PresentacionProducto, unidad: string): string {
  if (p.factor <= 1) return `1 ${unidad.toLowerCase()}`;
  return `${p.factor} ${enPlural(p.factor, unidad.toLowerCase())}`;
}

function FilaTablaPresentacion({ p, unidad }: { p: PresentacionProducto; unidad: string }) {
  return (
    <tr>
      <td className="px-3 py-2 font-medium text-dark">{normalizarNombrePresentacion(p.nombre)}</td>
      <td className="tabular px-3 py-2 text-muted">{textoFactorPresentacion(p, unidad)}</td>
      <td className={cn('tabular px-3 py-2 text-right font-semibold', p.precio === null ? 'text-gold-ink' : 'text-dark')}>
        {p.precio === null ? 'Sin precio' : formatCurrency(p.precio)}
      </td>
      <td className="hidden px-3 py-2 text-right font-mono text-muted sm:table-cell">{p.codigos[0] ?? '—'}</td>
    </tr>
  );
}

export function DetallePresentaciones({ producto }: { producto: Producto }) {
  const presentaciones = ordenPresentaciones(producto.presentaciones);
  return (
    <div className="flex flex-col gap-2.5 border-t border-line bg-light/70 px-3 py-3 md:px-4">
      <div className="overflow-x-auto rounded-tile bg-surface ring-1 ring-line">
        <table className="w-full min-w-[260px] text-left text-xs">
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="px-3 py-2 font-medium uppercase tracking-wide">Presentación</th>
              <th className="px-3 py-2 font-medium uppercase tracking-wide">Contiene</th>
              <th className="px-3 py-2 text-right font-medium uppercase tracking-wide">Precio</th>
              <th className="hidden px-3 py-2 text-right font-medium uppercase tracking-wide sm:table-cell">Código</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {presentaciones.map((p) => <FilaTablaPresentacion key={p.id} p={p} unidad={producto.unidad} />)}
          </tbody>
        </table>
      </div>
      {producto.sabores.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-medium text-muted">Variantes ({producto.sabores.length}):</span>
          {producto.sabores.map((s) => (
            <span key={s.id} className="rounded-full bg-surface px-2.5 py-0.5 font-medium text-dark ring-1 ring-line">{s.nombre}</span>
          ))}
        </div>
      )}
    </div>
  );
}
