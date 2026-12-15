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
const COLUMNAS = 'lg:grid-cols-[minmax(0,18rem)_minmax(0,13rem)_minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,21rem)_minmax(0,14rem)_minmax(0,1fr)_auto]';

export function EncabezadoProductos({ conBoton }: { conBoton: boolean }) {
  return (
    <div className={cn(COLUMNAS, 'hidden gap-4 pl-3 text-xs font-medium uppercase tracking-wide text-muted lg:grid', conBoton ? 'pr-16' : 'pr-3')}>
      <span className="pl-14">Producto</span><span>Categoría · SKU</span><span>Presentaciones y precio</span><span className="text-right">Avisos</span>
    </div>
  );
}

function Precios({ producto }: { producto: Producto }) {
  const vistas = producto.presentaciones.slice(0, PRESENTACIONES_EN_FILA);
  const resto = producto.presentaciones.length - vistas.length;
  return (
    // min-w-0: en la cuadrícula, sin esto la fila se estira al ancho de todos los precios y se sale de la tarjeta.
    <div className="sin-barra flex min-w-0 snap-x flex-nowrap gap-1.5 overflow-x-auto py-0.5 lg:flex-wrap lg:overflow-visible">
      {vistas.map((p) => (
        <div key={p.id} className="shrink-0 snap-start rounded-tile bg-light px-2.5 py-1 ring-1 ring-line">
          <p className="whitespace-nowrap text-xs font-medium uppercase tracking-wide text-muted">{p.nombre}</p>
          <p className={cn('tabular whitespace-nowrap text-sm font-semibold', p.precio !== null ? 'text-dark' : 'text-gold-ink')}>
            {p.precio !== null ? formatCurrency(p.precio) : 'Sin precio'}
          </p>
        </div>
      ))}
      {resto > 0 && <p className="grid shrink-0 place-items-center px-2 text-xs font-medium text-muted">+{resto}</p>}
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
        <p className="line-clamp-2 font-semibold leading-tight">{producto.nombre}</p>
        <p className="truncate text-xs font-normal text-muted">{producto.marca ?? NOMBRE_TIPO[producto.tipo]}</p>
      </div>
    </div>
  );
}

export function FilaProducto({ producto, categoria, nuevo, puedeEditar, className, onArchivar }: FilaProductoProps) {
  return (
    <li className={cn('flex items-center gap-3 rounded-card bg-surface p-2.5 ring-1 lg:p-3', nuevo ? 'ring-2 ring-mint' : 'ring-line hover:ring-primary', className)}>
      <Link href={rutaProducto(producto.id)} className={cn(COLUMNAS, 'grid min-w-0 flex-1 grid-cols-1 items-center gap-x-4 gap-y-1.5 rounded-tile lg:gap-y-2')}>
        <Nombre producto={producto} />
        <div className="min-w-0 lg:contents">
          <p className="truncate text-xs text-muted lg:hidden">
            {categoria ?? 'Sin categoría'} · {NOMBRE_TIPO[producto.tipo]} · {producto.sku}
          </p>
          <div className="hidden min-w-0 lg:block">
            <p className="truncate text-sm font-medium">{categoria ?? 'Sin categoría'}</p>
            <p className="flex min-w-0 items-center gap-1 text-xs font-normal text-muted">
              <span className="truncate">{NOMBRE_TIPO[producto.tipo]}</span>
              <span aria-hidden>·</span>
              <span className="shrink-0 whitespace-nowrap font-mono">{producto.sku}</span>
            </p>
          </div>
        </div>
        <div className="min-w-0"><Precios producto={producto} /></div>
        <div className="flex flex-wrap gap-1.5 empty:hidden lg:justify-end"><Faltantes producto={producto} /></div>
      </Link>
      {puedeEditar && (
        <button type="button" onClick={() => onArchivar(!producto.archivado)}
          aria-label={producto.archivado ? `Recuperar ${producto.nombre}` : `Archivar ${producto.nombre}`}
          className="grid h-11 w-11 flex-none place-items-center rounded-tile text-muted hover:bg-light hover:text-dark lg:h-10 lg:w-10">
          {producto.archivado ? <ArchiveRestore size={18} aria-hidden /> : <Archive size={18} aria-hidden />}
        </button>
      )}
    </li>
  );
}
