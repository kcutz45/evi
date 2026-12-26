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

import { Search } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { Input } from '@/components/ui/Input';
import { useDesbordeDerecho } from '@/hooks/useDesbordeDerecho';
import { cn } from '@/lib/cn';
import type { FiltroProductos } from '@/lib/catalogo';
import { NOMBRE_TIPO, TIPOS_PRODUCTO } from '@/types/catalogo';
import type { Categoria } from '@/types/categorias';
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

export function FiltrosProductos({ filtro, categorias, acciones, onCambiar }: FiltrosProductosProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { hayMas, revisar } = useDesbordeDerecho(ref);
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
        <div className="min-w-0 flex-1">
          <Input aria-label="Buscar producto" placeholder="Nombre, marca, SKU o código" icon={<Search size={18} aria-hidden />}
            value={filtro.texto} onChange={(e) => onCambiar({ texto: e.target.value })} autoFocus />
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
      <div className={cn('relative -mx-1', hayMas && 'after:pointer-events-none after:absolute after:inset-y-0 after:right-1 after:w-8 after:bg-gradient-to-r after:from-transparent after:to-light')}>
        <div ref={ref} onScroll={revisar} className="sin-barra flex snap-x flex-nowrap gap-2 overflow-x-auto px-1 pb-1">
          {CHIPS.map((c) => <Chip key={c.valor} activo={filtro.tipo === c.valor} texto={c.texto} onClick={() => onCambiar({ tipo: c.valor })} />)}
          <span className="mx-1 w-px flex-none bg-line" aria-hidden />
          <Chip activo={filtro.archivados} texto="Archivados" onClick={() => onCambiar({ archivados: !filtro.archivados })} />
        </div>
      </div>
    </div>
  );
}
