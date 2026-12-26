/**
 * PropuestaCompacta.tsx
 *
 * PROPÓSITO:  Encabezado con orden y fila de la lista de Productos: producto,
 *             categoría, existencia, estado y precio. Toda la fila se despliega;
 *             el nombre abre la ficha.
 * POR QUÉ EXISTE: Una tabla se compara de un vistazo; el estado va en una
 *             pastilla de color y el detalle queda a un toque.
 * DEPENDE DE: ComunProductos.tsx, DetalleProducto.tsx, lib/listaProductosVisual.ts
 * USADO EN:   components/erp/productos/FilaProducto.tsx, ListaProductos.tsx
 */
'use client';

import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { AGOTADO, type TextoExistencia } from '@/lib/inventario';
import type { ColumnaOrden, OrdenLista } from '@/lib/listaProductosFiltro';
import { resumenPrecios } from '@/lib/listaProductosVisual';
import { rutaProducto } from '@/lib/routes';
import { NOMBRE_TIPO, type Producto } from '@/types/catalogo';
import { AvisosProducto, BotonArchivarProducto, IconoProducto } from './ComunProductos';
import { DetalleProducto } from './DetalleProducto';

export interface PropuestaProductoProps {
  producto: Producto;
  categoria: string | null;
  hay: TextoExistencia | null;
  nuevo?: boolean;
  puedeEditar?: boolean;
  className?: string;
  onArchivar?: (archivar: boolean) => void;
}

const COLUMNAS = 'lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center lg:gap-4';

interface EncabezadoProps { conAccionExtra?: boolean; orden: OrdenLista | null; onOrden: (c: ColumnaOrden) => void }

export function EncabezadoCompacto({ conAccionExtra = false, orden, onOrden }: EncabezadoProps) {
  const titulo = (columna: ColumnaOrden, texto: string, clase?: string) => {
    const activa = orden?.columna === columna;
    const Icon = !activa ? ArrowUpDown : orden.ascendente ? ArrowUp : ArrowDown;
    return (
      <button type="button" onClick={() => onOrden(columna)} aria-label={`Ordenar por ${texto.toLowerCase()}${activa ? (orden.ascendente ? ', ascendente' : ', descendente') : ''}`}
        className={cn('inline-flex items-center gap-1.5 rounded py-1 hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary', activa && 'text-dark', clase)}>
        {texto} <Icon size={13} aria-hidden />
      </button>
    );
  };
  return (
    <div className={cn(COLUMNAS, 'hidden rounded-card bg-track/60 py-2 pl-4 text-xs font-semibold text-muted lg:grid', conAccionExtra ? 'pr-28' : 'pr-16')}>
      {titulo('nombre', 'Producto', 'justify-self-start')}
      <span>Categoría</span>
      {titulo('existencia', 'Existencia', 'justify-self-start')}
      <span>Estado</span>
      {titulo('precio', 'Precio de venta', 'justify-self-end')}
    </div>
  );
}

function Precio({ producto }: { producto: Producto }) {
  const r = resumenPrecios(producto);
  return (
    <div className="min-w-0 text-right">
      <p className={cn('tabular whitespace-nowrap text-sm font-semibold', r.precioMin === null ? 'text-gold-ink' : 'text-dark')}>{r.etiquetaPrincipal}</p>
      {r.detalle && <p className="truncate text-xs text-muted">{r.detalle}</p>}
    </div>
  );
}

function Estado({ producto, hay }: { producto: Producto; hay: TextoExistencia | null }) {
  const agotado = hay?.principal === AGOTADO;
  return (
    <div className="flex flex-wrap gap-1.5 empty:hidden lg:empty:flex">
      {hay && <Badge tone={agotado ? 'gold' : 'mint'}>{agotado ? AGOTADO : 'Con existencia'}</Badge>}
      <AvisosProducto producto={producto} />
    </div>
  );
}

function Celdas({ producto, categoria, hay }: Pick<PropuestaProductoProps, 'producto' | 'categoria' | 'hay'>) {
  const cantidad = hay && hay.principal !== AGOTADO ? hay.principal : null;
  return (
    <div className={cn(COLUMNAS, 'flex min-w-0 flex-1 flex-col gap-2')}>
      <div className="flex min-w-0 items-center gap-3">
        <IconoProducto tipo={producto.tipo} />
        <div className="min-w-0 flex-1">
          {/* Por encima del botón que cubre la fila: el nombre lleva a la ficha. */}
          <Link href={rutaProducto(producto.id)} className="relative z-10 line-clamp-2 text-sm font-semibold leading-snug text-dark hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{producto.nombre}</Link>
          <p className="truncate text-xs text-muted">{producto.marca ?? NOMBRE_TIPO[producto.tipo]} · <span className="font-mono">{producto.sku}</span></p>
        </div>
        <div className="flex-none lg:hidden"><Precio producto={producto} /></div>
      </div>
      <p className="hidden truncate text-sm text-muted lg:block">{categoria ?? 'Sin categoría'}</p>
      <p className={cn('tabular text-sm font-medium', cantidad ? 'text-dark' : 'hidden text-muted lg:block')}>
        {cantidad ?? '—'}
        {cantidad && hay?.equivalencia && <span className="block text-xs font-normal text-muted">{hay.equivalencia}</span>}
      </p>
      <Estado producto={producto} hay={hay} />
      <div className="hidden lg:block"><Precio producto={producto} /></div>
    </div>
  );
}

export function FilaCompacta({ producto, categoria, hay, nuevo = false, puedeEditar = false, className, onArchivar }: PropuestaProductoProps) {
  const [abierta, setAbierta] = useState(false);
  const idDetalle = `detalle-producto-${producto.id}`;
  return (
    <li className={cn('min-w-0', nuevo && 'bg-mint-soft/50', className)}>
      <div className={cn('relative flex items-center gap-2 px-3 py-3 transition-colors hover:bg-light md:px-4', abierta && 'bg-light')}>
        <Celdas producto={producto} categoria={categoria} hay={hay} />
        <button type="button" aria-expanded={abierta} aria-controls={idDetalle} onClick={() => setAbierta((v) => !v)}
          aria-label={`${abierta ? 'Ocultar' : 'Ver'} detalle de ${producto.nombre}`}
          className="grid size-10 flex-none place-items-center rounded-full text-muted outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary">
          <ChevronDown size={18} className={cn('transition-transform duration-200', abierta && 'rotate-180')} aria-hidden />
        </button>
        {puedeEditar && onArchivar && <div className="relative z-10"><BotonArchivarProducto producto={producto} onArchivar={onArchivar} /></div>}
      </div>
      {abierta && <div id={idDetalle}><DetalleProducto producto={producto} categoria={categoria} hay={hay} /></div>}
    </li>
  );
}
