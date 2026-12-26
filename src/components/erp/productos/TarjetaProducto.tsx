/**
 * TarjetaProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto en la cuadrícula de Productos: ícono, nombre,
 *            marca y SKU, cuánto hay, el precio de cada presentación en
 *            renglones y sus avisos (sin precio, sin código, variantes).
 *
 * POR QUÉ EXISTE: El cliente dijo (17-dic-2026) que la cuadrícula se ve
 *            mejor que la lista pero «no es muy grande»: tarjetas más
 *            anchas y con más aire, menos por fila.
 *
 * DEPENDE DE: components/erp/productos/FilaProducto.tsx (piezas compartidas)
 * USADO EN:   components/erp/productos/ListaProductos.tsx
 * ---------------------------------------------------------------
 */
import { Archive, ArchiveRestore, ChevronRight, Package } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { AGOTADO } from '@/lib/inventario';
import { rutaProducto } from '@/lib/routes';
import { NOMBRE_TIPO } from '@/types/catalogo';
import { Faltantes, ICONO_TIPO, PreciosEnRenglones, type FilaProductoProps } from './FilaProducto';

export function TarjetaProducto({ producto, categoria, hay, nuevo, puedeEditar, className, onArchivar }: FilaProductoProps) {
  const Icon = ICONO_TIPO[producto.tipo] ?? Package;
  return (
    <li className={cn('relative flex min-w-0 flex-col overflow-hidden rounded-sheet bg-surface p-4 shadow-card ring-1 md:p-5', nuevo ? 'ring-2 ring-mint' : 'ring-line hover:ring-primary', className)}>
      <Link href={rutaProducto(producto.id)} className="flex flex-1 flex-col gap-3.5">
        <div className="flex items-start gap-3 pr-10">
          <span className="grid h-12 w-12 flex-none place-items-center rounded-tile bg-primary-soft text-primary dark:text-dark">
            <Icon size={22} strokeWidth={1.9} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-base font-semibold leading-tight">{producto.nombre}</p>
            <p className="truncate text-xs font-normal text-muted">{producto.marca ?? NOMBRE_TIPO[producto.tipo]} · <span className="font-mono">{producto.sku}</span></p>
          </div>
        </div>
        {hay && (
          <p className={cn('rounded-tile px-3 py-2 text-sm font-medium', hay.principal === AGOTADO ? 'bg-gold-soft text-gold-ink' : 'bg-mint-soft text-mint-ink dark:text-mint-dark')}>
            {hay.principal}{hay.equivalencia && <span className="font-normal"> · {hay.equivalencia}</span>}
          </p>
        )}
        <div className="rounded-tile bg-light px-3 py-2.5"><PreciosEnRenglones producto={producto} /></div>
        <p className="mt-auto truncate text-xs font-medium text-muted">{categoria ?? 'Sin categoría'}</p>
        <div className="flex flex-wrap gap-1.5 empty:hidden"><Faltantes producto={producto} /></div>
      </Link>
      {puedeEditar ? (
        <button type="button" onClick={() => onArchivar(!producto.archivado)}
          aria-label={producto.archivado ? `Recuperar ${producto.nombre}` : `Archivar ${producto.nombre}`}
          className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-tile bg-surface text-muted hover:bg-light hover:text-dark lg:h-9 lg:w-9">
          {producto.archivado ? <ArchiveRestore size={18} aria-hidden /> : <Archive size={18} aria-hidden />}
        </button>
      ) : <ChevronRight size={18} className="absolute right-4 top-5 text-muted" aria-hidden />}
    </li>
  );
}
