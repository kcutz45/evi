/**
 * ComunProductos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Piezas compartidas por las listas de productos: ícono
 *            del tipo de producto, avisos compactos y botón de archivar.
 *
 * POR QUÉ EXISTE: Evita duplicar entre la vista real de /productos y
 *            la lista de Productos (propuesta A, elegida en la ronda 13).
 *
 * DEPENDE DE: components/ui/Badge.tsx, types/catalogo.ts
 * USADO EN:   components/erp/productos/FilaProducto.tsx y
 *             components/erp/productos/lista/*
 * ---------------------------------------------------------------
 */
'use client';

import { Archive, ArchiveRestore, Package, Pill, Scale, Wrench, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import type { Producto, TipoProductoFila } from '@/types/catalogo';

export const ICONO_TIPO_PRODUCTO: Partial<Record<TipoProductoFila, LucideIcon>> = {
  peso: Scale,
  medicamento: Pill,
  servicio: Wrench,
};

export function IconoProducto({ tipo, grande = false }: { tipo: TipoProductoFila; grande?: boolean }) {
  const Icon = ICONO_TIPO_PRODUCTO[tipo] ?? Package;
  return (
    <span className={cn('grid flex-none place-items-center rounded-tile bg-primary-soft text-primary dark:text-dark', grande ? 'h-12 w-12' : 'h-11 w-11')}>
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
