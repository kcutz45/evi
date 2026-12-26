/**
 * FilaProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto en la lista de /productos (Propuesta A: fila
 *            compacta expandible) y piezas compartidas con las tarjetas.
 *
 * POR QUÉ EXISTE: Aplica la mejora de la decimotercera ronda: filas
 *            parejas en escritorio con resumen de precios, expansión de
 *            presentaciones/variantes sin salir de la lista y encabezado único.
 *
 * DEPENDE DE: components/erp/productos/lista/*, lib/listaProductosVisual.ts
 * USADO EN:   components/erp/productos/ListaProductos.tsx, TarjetaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { PRESENTACIONES_EN_FILA } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import type { TextoExistencia } from '@/lib/inventario';
import { normalizarNombrePresentacion, ordenPresentaciones } from '@/lib/listaProductosVisual';
import type { Producto } from '@/types/catalogo';
import { AvisosProducto, ICONO_TIPO_PRODUCTO } from './lista/ComunProductos';
import { EncabezadoCompacto, FilaCompacta } from './lista/PropuestaCompacta';

export const ICONO_TIPO = ICONO_TIPO_PRODUCTO;

export interface FilaProductoProps {
  producto: Producto;
  // "Bebidas › Gaseosas" o null.
  categoria: string | null;
  // «4 cajas + 2 bolsas», «Agotado»; null = no lleva existencia o todavía no cargó.
  hay: TextoExistencia | null;
  nuevo: boolean;
  puedeEditar: boolean;
  className?: string;
  onArchivar: (archivar: boolean) => void;
}

export function Faltantes({ producto }: { producto: Producto }) {
  return <AvisosProducto producto={producto} />;
}

export function EncabezadoProductos({ conBoton }: { conBoton: boolean }) {
  return <EncabezadoCompacto conAccionExtra={conBoton} />;
}

// Una presentación por renglón para la vista de tarjetas, con nombres normalizados.
export function PreciosEnRenglones({ producto, todas = false }: { producto: Producto; todas?: boolean }) {
  const ordenadas = ordenPresentaciones(producto.presentaciones);
  const vistas = todas ? ordenadas : ordenadas.slice(0, PRESENTACIONES_EN_FILA);
  const resto = ordenadas.length - vistas.length;
  return (
    <dl className="flex min-w-0 flex-col gap-0.5 text-sm">
      {vistas.map((p) => (
        <div key={p.id} className="flex min-w-0 items-baseline justify-between gap-3">
          <dt className="truncate text-muted">{normalizarNombrePresentacion(p.nombre)}</dt>
          <dd className={cn('tabular shrink-0 font-semibold', p.precio === null ? 'text-gold-ink' : 'text-dark')}>
            {p.precio === null ? 'Sin precio' : formatCurrency(p.precio)}
          </dd>
        </div>
      ))}
      {resto > 0 && (
        <Link href={`/productos/${producto.id}`} className="text-xs font-medium text-primary hover:underline">
          y {resto} más
        </Link>
      )}
    </dl>
  );
}

export function FilaProducto({ producto, categoria, hay, nuevo, puedeEditar, className, onArchivar }: FilaProductoProps) {
  return (
    <FilaCompacta
      producto={producto}
      categoria={categoria}
      hay={hay}
      nuevo={nuevo}
      puedeEditar={puedeEditar}
      className={className}
      onArchivar={onArchivar}
    />
  );
}
