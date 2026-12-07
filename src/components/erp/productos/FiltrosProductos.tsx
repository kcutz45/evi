/**
 * FiltrosProductos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Buscador (nombre, marca, SKU o código con el lector) y
 *            chips de tipo y de archivados.
 *
 * POR QUÉ EXISTE: docs/ERP_DISENO.md: filtros en chips arriba de la
 *            lista. El buscador toma el foco al abrir (el lector escribe
 *            directo en él).
 *
 * USADO EN:   components/erp/productos/ListaProductos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Search } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import type { FiltroProductos } from '@/lib/catalogo';
import { NOMBRE_TIPO, TIPOS_PRODUCTO } from '@/types/catalogo';
import type { Categoria } from '@/types/categorias';
import { SelectorCategoria } from '../SelectorCategoria';

interface FiltrosProductosProps {
  filtro: FiltroProductos;
  categorias: Categoria[];
  onCambiar: (cambio: Partial<FiltroProductos>) => void;
}

const CHIPS: { valor: FiltroProductos['tipo']; texto: string }[] = [
  { valor: 'todos', texto: 'Todos' },
  ...TIPOS_PRODUCTO.map((t) => ({ valor: t, texto: NOMBRE_TIPO[t] })),
];

function Chip({ activo, texto, onClick }: { activo: boolean; texto: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={cn(
        'min-h-11 flex-none rounded-full px-3.5 py-2 text-xs font-medium ring-1 transition-colors md:min-h-9',
        activo ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line hover:text-dark',
      )}
    >
      {texto}
    </button>
  );
}

export function FiltrosProductos({ filtro, categorias, onCambiar }: FiltrosProductosProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,15rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <Input
          aria-label="Buscar producto"
          placeholder="Buscá por nombre, marca, SKU o escaneá el código"
          icon={<Search size={18} aria-hidden />}
          value={filtro.texto}
          onChange={(e) => onCambiar({ texto: e.target.value })}
          autoFocus
        />
        {categorias.length > 0 && (
          <SelectorCategoria modo="filtro" vacio="Todas las categorías" categorias={categorias} value={filtro.categoria}
            onChange={(categoria) => onCambiar({ categoria })} />
        )}
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {CHIPS.map((c) => (
          <Chip key={c.valor} activo={filtro.tipo === c.valor} texto={c.texto} onClick={() => onCambiar({ tipo: c.valor })} />
        ))}
        <span className="mx-1 w-px flex-none bg-line" aria-hidden />
        <Chip activo={filtro.archivados} texto="Archivados" onClick={() => onCambiar({ archivados: !filtro.archivados })} />
      </div>
    </div>
  );
}
