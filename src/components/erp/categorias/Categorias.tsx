/**
 * Categorias.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de categorías: crear una nueva, agregar de una
 *            vez las sugeridas del giro, ver activas o archivadas y
 *            manejar cada categoría con sus subcategorías.
 *
 * POR QUÉ EXISTE: Fase 2b. Sirve para buscar y filtrar productos y,
 *            más adelante, para reportes por categoría.
 *
 * DEPENDE DE: lib/categorias.ts, components/erp/categorias/TarjetaCategoria.tsx
 * USADO EN:   app/(erp)/productos/categorias/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { FolderPlus, Layers } from 'lucide-react';
import { useState } from 'react';
import { useEjemplos } from '@/hooks/useEjemplos';
import type { Vista } from '@/hooks/useVista';
import { cn } from '@/lib/cn';
import { armarArbol } from '@/lib/categorias';
import type { CambioCategoria, Categoria } from '@/types/categorias';
import { EsqueletoLista } from '../EsqueletoLista';
import { PestanasProductos } from '../productos/PestanasProductos';
import { VacioErp } from '../VacioErp';
import { AvisoEdicion, BotonEditar } from '../ModoEdicion';
import { NombreEnLinea } from '../NombreEnLinea';
import { SelectorVista } from '../SelectorVista';
import { enCascada } from '../movimiento';
import { SugeridasCategorias } from './SugeridasCategorias';
import { TarjetaCategoria } from './TarjetaCategoria';

interface CategoriasProps {
  categorias: Categoria[];
  sugeridas: string[];
  giro: string;
  isLoading: boolean;
  enviando: boolean;
  vista: Vista;
  onVista: (v: Vista) => void;
  onGuardar: (cambio: CambioCategoria) => Promise<boolean>;
  onSugeridas: (nombres: string[]) => void;
}

function Nueva({ enviando, onGuardar }: Pick<CategoriasProps, 'enviando' | 'onGuardar'>) {
  const { categoria } = useEjemplos();
  const [abierta, setAbierta] = useState(false);
  if (!abierta) {
    return (
      <button type="button" onClick={() => setAbierta(true)}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft sm:w-fit">
        <FolderPlus size={18} aria-hidden /> Nueva categoría
      </button>
    );
  }
  return (
    <div className="rounded-sheet bg-surface p-3 shadow-card ring-1 ring-line">
      <NombreEnLinea etiqueta="Nombre de la categoría" placeholder={`Ej. ${categoria}`} enviando={enviando}
        onGuardar={(nombre) => onGuardar({ nombre })} onCerrar={() => setAbierta(false)} />
    </div>
  );
}

type ArbolProps = Pick<CategoriasProps, 'categorias' | 'enviando' | 'vista' | 'onGuardar'> & { archivadas: boolean; editando: boolean };

function Arbol({ categorias, archivadas, editando, enviando, vista, onGuardar }: ArbolProps) {
  const ramas = armarArbol(categorias, archivadas);
  if (ramas.length === 0) {
    return (
      <VacioErp
        Icon={Layers}
        mensaje={archivadas ? 'No hay categorías archivadas.' : `No hay categorías registradas. ${editando ? 'Cree una o agregue las sugeridas.' : 'Agregue una sugerida o presione Editar para crear otra.'}`}
      />
    );
  }
  return (
    <ul className={vista === 'lista' ? 'flex flex-col gap-2' : 'grid grid-cols-1 items-start gap-3 lg:grid-cols-2 2xl:grid-cols-3'}>
      {ramas.map((r, i) => <TarjetaCategoria key={r.categoria.id} rama={r} editable={editando} enviando={enviando} onGuardar={onGuardar} className={enCascada(i)} />)}
    </ul>
  );
}

export function Categorias(props: CategoriasProps) {
  const [archivadas, setArchivadas] = useState(false);
  const [editando, setEditando] = useState(false);
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <PestanasProductos />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Categorías</h1>
          <p className="order-last basis-full text-sm text-muted">Agrupan sus productos para encontrarlos más rápido. Ejemplo: Bebidas, y dentro, Gaseosas y Jugos.</p>
          <div className="flex items-center gap-2">
            <SelectorVista vista={props.vista} onCambiar={props.onVista} />
            <BotonEditar editando={editando} onCambiar={setEditando} />
            <button type="button" aria-pressed={archivadas} onClick={() => setArchivadas(!archivadas)}
              className={cn('min-h-11 rounded-full px-3.5 py-2 text-xs font-medium ring-1 lg:min-h-0', archivadas ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line')}>
              Archivadas
            </button>
          </div>
        </div>
      </header>
      <AvisoEdicion editando={editando} onCambiar={setEditando} que="las categorías" />
      {editando && !archivadas && <Nueva enviando={props.enviando} onGuardar={props.onGuardar} />}
      {!archivadas && !props.isLoading && <SugeridasCategorias sugeridas={props.sugeridas} giro={props.giro} enviando={props.enviando} onAgregar={props.onSugeridas} />}
      {props.isLoading ? <EsqueletoLista /> : <Arbol {...props} archivadas={archivadas} editando={editando} />}
    </div>
  );
}
