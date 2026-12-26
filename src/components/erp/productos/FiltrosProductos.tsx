/**
 * FiltrosProductos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Buscador (nombre, marca, SKU o código con el lector) y
 *            chips de tipo y de archivados.
 *
 * POR QUÉ EXISTE: docs/ERP_DISENO.md: filtros en chips arriba de la
 *            lista. El buscador toma el foco al abrir (el lector escribe
 *            directo en él). En celular los chips mantienen pista suave a
 *            la derecha mientras haya más opciones por ver.
 *
 * USADO EN:   components/erp/productos/ListaProductos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { FiltroProductos } from '@/lib/catalogo';
import { NOMBRE_TIPO, TIPOS_PRODUCTO } from '@/types/catalogo';
import type { Categoria } from '@/types/categorias';
import { BuscadorConFiltro } from '../BuscadorConFiltro';
import { SelectorCategoria } from '../SelectorCategoria';

interface FiltrosProductosProps {
  filtro: FiltroProductos;
  categorias: Categoria[];
  acciones?: ReactNode;
  onCambiar: (cambio: Partial<FiltroProductos>) => void;
}

const CHIPS: { valor: FiltroProductos['tipo']; texto: string }[] = [
  { valor: 'todos', texto: 'Todos' },
  ...TIPOS_PRODUCTO.map((t) => ({ valor: t, texto: NOMBRE_TIPO[t] })),
];

// También la usan los filtros de Movimientos.
export function Chip({ activo, texto, onClick }: { activo: boolean; texto: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={cn(
        'min-h-11 flex-none snap-start whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium ring-1 transition-colors lg:min-h-9',
        activo ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line hover:text-dark',
      )}
    >
      {texto}
    </button>
  );
}

// «Archivados» es una opción más: se ven aparte, de cualquier tipo.
const OPCIONES = [...CHIPS, { valor: 'archivados' as const, texto: 'Archivados' }];

export function FiltrosProductos({ filtro, categorias, acciones, onCambiar }: FiltrosProductosProps) {
  return (
    <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
      <div className="min-w-0 flex-1">
        <BuscadorConFiltro etiqueta="Buscar producto" placeholder="Nombre, marca, SKU o código" autoFocus
          texto={filtro.texto} onTexto={(texto) => onCambiar({ texto })}
          filtro={filtro.archivados ? 'archivados' : filtro.tipo} opciones={OPCIONES}
          onFiltro={(f) => onCambiar(f === 'archivados' ? { archivados: true, tipo: 'todos' } : { archivados: false, tipo: f })} />
      </div>
      {(categorias.length > 0 || acciones) && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {categorias.length > 0 && (
            <div className="min-w-[11.5rem] flex-1 md:w-56 md:flex-none">
              <SelectorCategoria modo="filtro" vacio="Todas las categorías" categorias={categorias} value={filtro.categoria}
                onChange={(categoria) => onCambiar({ categoria })} />
            </div>
          )}
          {acciones && <div className="flex flex-none items-center gap-2">{acciones}</div>}
        </div>
      )}
    </div>
  );
}
