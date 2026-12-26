/**
 * FiltrosInventario.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Buscar en el inventario y filtrar por categoría, ubicación
 *            o "solo bajos"; elegir lista o cuadrícula y si se divide
 *            por categoría.
 *
 * POR QUÉ EXISTE: Con muchos productos se busca por pasillo (categoría
 *            y subcategoría) o por lo que se está acabando.
 *
 * USADO EN:   components/erp/inventario/ListaInventario.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Search } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import type { FiltroInventario } from '@/hooks/useInventario';
import type { Vista } from '@/hooks/useVista';
import { cn } from '@/lib/cn';
import type { Categoria } from '@/types/categorias';
import type { Ubicacion } from '@/types/inventario';
import { BotonAgrupar } from '../GruposCategoria';
import { SelectorCategoria } from '../SelectorCategoria';
import { SelectorVista } from '../SelectorVista';

interface FiltrosInventarioProps {
  filtro: FiltroInventario;
  ubicaciones: Ubicacion[];
  categorias: Categoria[];
  vista: Vista;
  agrupar: boolean;
  onFiltro: (cambio: Partial<FiltroInventario>) => void;
  onVista: (v: Vista) => void;
  onAgrupar: (a: boolean) => void;
}

const chip = (activo: boolean) => cn('min-h-11 rounded-tile px-3 text-xs font-medium ring-1 lg:min-h-10',
  activo ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line hover:text-dark');

export function FiltrosInventario({ filtro, ubicaciones, categorias, vista, agrupar, onFiltro, onVista, onAgrupar }: FiltrosInventarioProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-[14rem] flex-[2]">
          <Input icon={<Search size={18} aria-hidden />} placeholder="Busque o escanee un producto" value={filtro.texto}
            onChange={(e) => onFiltro({ texto: e.target.value })} aria-label="Buscar en inventario" />
        </div>
        {categorias.length > 0 && (
          <div className="min-w-[14rem] flex-1">
            <SelectorCategoria modo="filtro" vacio="Todas las categorías" categorias={categorias} value={filtro.categoria}
              onChange={(categoria) => onFiltro({ categoria })} />
          </div>
        )}
        {categorias.length > 0 && <BotonAgrupar activo={agrupar} onCambiar={onAgrupar} />}
        <SelectorVista vista={vista} onCambiar={onVista} />
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por ubicación">
        <button type="button" aria-pressed={!filtro.ubicacion} onClick={() => onFiltro({ ubicacion: '' })} className={chip(!filtro.ubicacion)}>Todas</button>
        {ubicaciones.map((u) => (
          <button key={u.id} type="button" aria-pressed={filtro.ubicacion === u.id} onClick={() => onFiltro({ ubicacion: u.id })}
            className={chip(filtro.ubicacion === u.id)}>{u.nombre}</button>
        ))}
        <button type="button" aria-pressed={filtro.soloBajos} onClick={() => onFiltro({ soloBajos: !filtro.soloBajos })}
          className={chip(filtro.soloBajos)}>Solo bajos</button>
      </div>
    </div>
  );
}
