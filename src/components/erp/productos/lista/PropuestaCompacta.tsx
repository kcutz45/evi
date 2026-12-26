/**
 * PropuestaCompacta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Propuesta A para Lista de Productos (recomendada): filas
 *            de altura uniforme con precio resumido («Desde Q… · N precios»)
 *            y botón accesible para expandir presentaciones y variantes.
 *
 * POR QUÉ EXISTE: Mantiene filas parejas sin importar si un producto
 *            tiene 1 o 7 presentaciones, y permite ver todo sin salir
 *            de la lista.
 *
 * DEPENDE DE: ComunProductos.tsx, lib/listaProductosVisual.ts, lib/routes.ts
 * USADO EN:   components/erp/productos/FilaProducto.tsx (la propuesta elegida en la ronda 13)
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronDown, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { AGOTADO, type TextoExistencia } from '@/lib/inventario';
import { resumenPrecios } from '@/lib/listaProductosVisual';
import { rutaProducto } from '@/lib/routes';
import { NOMBRE_TIPO, type Producto } from '@/types/catalogo';
import { AvisosProducto, BotonArchivarProducto, DetallePresentaciones, IconoProducto } from './ComunProductos';

export interface PropuestaProductoProps {
  producto: Producto;
  categoria: string | null;
  hay: TextoExistencia | null;
  nuevo?: boolean;
  puedeEditar?: boolean;
  className?: string;
  onArchivar?: (archivar: boolean) => void;
}

const GRID_COMPACTA =
  'lg:grid lg:grid-cols-[minmax(0,1.75fr)_minmax(0,0.95fr)_minmax(0,1.05fr)_minmax(0,0.95fr)_minmax(0,9.5rem)] lg:items-center lg:gap-4';

export function EncabezadoCompacto({ conAccionExtra = false }: { conAccionExtra?: boolean }) {
  return (
    <div
      className={cn(
        GRID_COMPACTA,
        'hidden border-b border-line px-3 pb-2 text-xs font-medium uppercase tracking-wide text-muted lg:grid',
        conAccionExtra ? 'pr-24' : 'pr-14',
      )}
    >
      <span className="pl-12">Producto</span>
      <span>Categoría</span>
      <span>Existencia</span>
      <span className="text-right">Precio de venta</span>
      <span className="text-right">Avisos</span>
    </div>
  );
}

function CeldaPrecioResumen({ producto }: { producto: Producto }) {
  const resumen = resumenPrecios(producto);
  return (
    <div className="min-w-0 text-right">
      <p className={cn('tabular whitespace-nowrap text-sm font-semibold', resumen.precioMin === null ? 'text-gold-ink' : 'text-dark')}>
        {resumen.etiquetaPrincipal}
      </p>
      {resumen.detalle && <p className="truncate text-xs text-muted">{resumen.detalle}</p>}
    </div>
  );
}

function BotonExpandir({
  expandido,
  cantidad,
  idDetalle,
  nombre,
  onToggle,
}: {
  expandido: boolean;
  cantidad: number;
  idDetalle: string;
  nombre: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={expandido}
      aria-controls={idDetalle}
      aria-label={expandido ? `Ocultar detalle de ${nombre}` : `Ver ${cantidad} presentaciones de ${nombre}`}
      onClick={onToggle}
      className="grid h-11 w-11 flex-none place-items-center rounded-tile text-muted transition-colors hover:bg-light hover:text-dark lg:h-9 lg:w-9"
    >
      <ChevronDown size={18} className={cn('transition-transform duration-200', expandido && 'rotate-180')} aria-hidden />
    </button>
  );
}

function EnlaceFilaCompacta({ producto, categoria, hay }: { producto: Producto; categoria: string | null; hay: TextoExistencia | null }) {
  return (
    <Link href={rutaProducto(producto.id)} className={cn(GRID_COMPACTA, 'flex min-w-0 flex-1 flex-col gap-2 rounded-tile')}>
      <div className="flex w-full min-w-0 items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <IconoProducto tipo={producto.tipo} />
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-semibold leading-snug text-dark lg:truncate">{producto.nombre}</p>
            <p className="truncate text-xs text-muted">
              {producto.marca ?? NOMBRE_TIPO[producto.tipo]} · <span className="font-mono">{producto.sku}</span>
            </p>
          </div>
        </div>
        <div className="shrink-0 lg:hidden"><CeldaPrecioResumen producto={producto} /></div>
      </div>
      <p className="hidden truncate text-xs font-medium text-muted lg:block">{categoria ?? 'Sin categoría'}</p>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs lg:block lg:min-w-0">
        <p className={cn('tabular truncate text-xs font-medium lg:text-sm lg:font-semibold', hay?.principal === AGOTADO ? 'text-gold-ink' : 'text-dark')}>
          <span className="text-muted lg:hidden">Hay: </span>
          {hay?.principal ?? '—'}
          {hay?.equivalencia && <span className="font-normal text-muted lg:block lg:truncate lg:text-xs"><span className="lg:hidden"> · </span>{hay.equivalencia}</span>}
        </p>
        <p className="truncate text-xs text-muted lg:hidden">{categoria ?? 'Sin categoría'}</p>
      </div>
      <div className="hidden lg:block"><CeldaPrecioResumen producto={producto} /></div>
      <div className="flex flex-wrap gap-1.5 empty:hidden lg:justify-end"><AvisosProducto producto={producto} /></div>
    </Link>
  );
}

export function FilaCompacta({
  producto,
  categoria,
  hay,
  nuevo = false,
  puedeEditar = false,
  className,
  onArchivar,
}: PropuestaProductoProps) {
  const [expandido, setExpandido] = useState(false);
  const tieneDetalle = producto.presentaciones.length > 1 || producto.sabores.length > 1;
  const idDetalle = `detalle-producto-${producto.id}`;

  return (
    <li className={cn('min-w-0 overflow-hidden rounded-card bg-surface ring-1 transition-colors', nuevo ? 'ring-2 ring-mint' : 'ring-line hover:ring-primary', className)}>
      <div className="flex items-center gap-1.5 px-3 py-2.5 lg:py-2.5">
        <EnlaceFilaCompacta producto={producto} categoria={categoria} hay={hay} />
        <div className="flex flex-none items-center gap-1">
          {tieneDetalle ? (
            <BotonExpandir expandido={expandido} cantidad={producto.presentaciones.length} idDetalle={idDetalle}
              nombre={producto.nombre} onToggle={() => setExpandido((v) => !v)} />
          ) : (
            <span className="hidden h-9 w-9 place-items-center text-muted-soft lg:grid" aria-hidden><ChevronRight size={16} /></span>
          )}
          {puedeEditar && onArchivar && <BotonArchivarProducto producto={producto} onArchivar={onArchivar} />}
        </div>
      </div>
      {expandido && tieneDetalle && <div id={idDetalle}><DetallePresentaciones producto={producto} /></div>}
    </li>
  );
}
