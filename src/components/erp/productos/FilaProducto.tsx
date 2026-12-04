/**
 * FilaProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto en la lista, en columnas: nombre y marca,
 *            categoría y SKU, presentaciones con precio, avisos y el
 *            botón de archivar. También el encabezado de esas columnas.
 *
 * POR QUÉ EXISTE: Que el Gerente vea de un vistazo qué le falta a cada
 *            producto (pastilla dorada "Sin precio" / "Sin código").
 *
 * DEPENDE DE: lib/formatCurrency.ts, types/catalogo.ts
 * USADO EN:   components/erp/productos/ListaProductos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Archive, ArchiveRestore, Package, Pill, Scale, Wrench, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { PRESENTACIONES_EN_FILA } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatCurrency';
import { rutaProducto } from '@/lib/routes';
import { NOMBRE_TIPO, type Producto, type TipoProductoFila } from '@/types/catalogo';

export const ICONO_TIPO: Partial<Record<TipoProductoFila, LucideIcon>> = { peso: Scale, medicamento: Pill, servicio: Wrench };

export interface FilaProductoProps {
  producto: Producto;
  // "Bebidas › Gaseosas" o null.
  categoria: string | null;
  nuevo: boolean;
  puedeEditar: boolean;
  className?: string;
  onArchivar: (archivar: boolean) => void;
}

export function Faltantes({ producto }: { producto: Producto }) {
  const sinPrecio = producto.presentaciones.some((p) => p.precio === null);
  const sinCodigo = producto.tipo !== 'servicio' && producto.presentaciones.every((p) => p.codigos.length === 0);
  return (
    <>
      {producto.receta && <Badge tone="primary">Receta</Badge>}
      {sinPrecio && <Badge tone="gold">Sin precio</Badge>}
      {sinCodigo && <Badge tone="neutral">Sin código</Badge>}
    </>
  );
}

// Producto | Categoría y SKU | Precios | Avisos: mismas columnas en el
// encabezado y en cada fila para que todo quede alineado.
const COLUMNAS = 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,2.4fr)_7rem]';

export function EncabezadoProductos({ conBoton }: { conBoton: boolean }) {
  return (
    <div className={cn(COLUMNAS, 'hidden gap-4 pl-3 text-[11px] font-bold uppercase tracking-wide text-muted lg:grid', conBoton ? 'pr-16' : 'pr-3')}>
      <span className="pl-14">Producto</span><span>Categoría · SKU</span><span>Presentaciones y precio</span><span className="text-right">Avisos</span>
    </div>
  );
}

function Precios({ producto }: { producto: Producto }) {
  const vistas = producto.presentaciones.slice(0, PRESENTACIONES_EN_FILA);
  const resto = producto.presentaciones.length - vistas.length;
  return (
    <div className="inline-flex max-w-full divide-x divide-line overflow-hidden rounded-tile bg-light ring-1 ring-line">
      {vistas.map((p) => (
        <div key={p.id} className="min-w-0 px-3 py-1.5">
          <p className="truncate text-[10px] font-bold uppercase tracking-wide text-muted">{p.nombre}</p>
          <p className={cn('whitespace-nowrap text-sm font-black', p.precio !== null ? 'text-dark' : 'text-gold-ink')}>
            {p.precio !== null ? formatCurrency(p.precio) : 'Sin precio'}
          </p>
        </div>
      ))}
      {resto > 0 && <p className="grid place-items-center px-3 text-xs font-black text-muted">+{resto}</p>}
    </div>
  );
}

function Nombre({ producto }: { producto: Producto }) {
  const Icon = ICONO_TIPO[producto.tipo] ?? Package;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="grid h-11 w-11 flex-none place-items-center rounded-tile bg-light text-muted">
        <Icon size={20} strokeWidth={1.9} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate font-extrabold leading-tight">{producto.nombre}</p>
        <p className="truncate text-xs font-semibold text-muted">{producto.marca ?? NOMBRE_TIPO[producto.tipo]}</p>
      </div>
    </div>
  );
}

export function FilaProducto({ producto, categoria, nuevo, puedeEditar, className, onArchivar }: FilaProductoProps) {
  return (
    <li className={cn('flex items-center gap-3 rounded-card bg-surface p-3 ring-1', nuevo ? 'ring-2 ring-mint' : 'ring-line hover:ring-primary', className)}>
      <Link href={rutaProducto(producto.id)} className={cn(COLUMNAS, 'grid min-w-0 flex-1 grid-cols-1 items-center gap-x-4 gap-y-2 rounded-tile')}>
        <Nombre producto={producto} />
        <div className="min-w-0 pl-14 lg:pl-0">
          <p className="truncate text-sm font-bold">{categoria ?? 'Sin categoría'}</p>
          <p className="truncate text-xs font-semibold text-muted">{NOMBRE_TIPO[producto.tipo]} · {producto.sku}</p>
        </div>
        <div className="pl-14 lg:pl-0"><Precios producto={producto} /></div>
        <div className="flex flex-wrap gap-1.5 pl-14 empty:hidden lg:justify-end lg:pl-0"><Faltantes producto={producto} /></div>
      </Link>
      {puedeEditar && (
        <button type="button" onClick={() => onArchivar(!producto.archivado)}
          aria-label={producto.archivado ? `Recuperar ${producto.nombre}` : `Archivar ${producto.nombre}`}
          className="grid h-10 w-10 flex-none place-items-center rounded-tile text-muted hover:bg-light hover:text-dark">
          {producto.archivado ? <ArchiveRestore size={18} aria-hidden /> : <Archive size={18} aria-hidden />}
        </button>
      )}
    </li>
  );
}
