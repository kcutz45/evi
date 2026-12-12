/**
 * TarjetaProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto en la cuadrícula de Productos: ícono, nombre,
 *            marca, categoría, SKU y el precio de cada presentación en
 *            una tablita, con sus avisos (sin precio, sin código).
 *
 * POR QUÉ EXISTE: Mismo estilo que la tarjeta de Inventario pero más
 *            chica: caben más por fila y los precios se leen alineados.
 *
 * USADO EN:   components/erp/productos/ListaProductos.tsx
 * ---------------------------------------------------------------
 */
import { Archive, ArchiveRestore, ChevronRight, Package } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { rutaProducto } from '@/lib/routes';
import { NOMBRE_TIPO } from '@/types/catalogo';
import { Faltantes, ICONO_TIPO, type FilaProductoProps } from './FilaProducto';

export function TarjetaProducto({ producto, categoria, nuevo, puedeEditar, className, onArchivar }: FilaProductoProps) {
  const Icon = ICONO_TIPO[producto.tipo] ?? Package;
  return (
    <li className={cn('relative flex flex-col gap-2.5 rounded-card bg-surface p-3 ring-1 md:p-3.5', nuevo ? 'ring-2 ring-mint' : 'ring-line hover:ring-primary', className)}>
      <Link href={rutaProducto(producto.id)} className="flex flex-1 flex-col gap-2.5">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 flex-none place-items-center rounded-tile bg-light text-muted">
            <Icon size={20} strokeWidth={1.9} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 font-semibold leading-tight">{producto.nombre}</p>
            <p className="truncate text-xs font-normal text-muted">{producto.marca ?? NOMBRE_TIPO[producto.tipo]}</p>
          </div>
          {!puedeEditar && <ChevronRight size={18} className="flex-none text-muted" aria-hidden />}
        </div>
        <dl className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1.5 rounded-tile bg-light px-3 py-2 text-xs">
          {producto.presentaciones.map((p) => (
            <div key={p.id} className="contents">
              <dt className="font-medium text-muted">{p.nombre}</dt>
              <dd className="tabular whitespace-nowrap text-right font-semibold">{p.precio !== null ? formatCurrency(p.precio) : '—'}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-auto truncate text-xs font-medium text-muted-soft">{categoria ?? 'Sin categoría'} · {producto.sku}</p>
        <div className="flex flex-wrap gap-1.5 empty:hidden"><Faltantes producto={producto} /></div>
      </Link>
      {puedeEditar && (
        <button type="button" onClick={() => onArchivar(!producto.archivado)}
          aria-label={producto.archivado ? `Recuperar ${producto.nombre}` : `Archivar ${producto.nombre}`}
          className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-tile bg-surface text-muted hover:bg-light hover:text-dark md:h-9 md:w-9">
          {producto.archivado ? <ArchiveRestore size={18} aria-hidden /> : <Archive size={18} aria-hidden />}
        </button>
      )}
    </li>
  );
}
