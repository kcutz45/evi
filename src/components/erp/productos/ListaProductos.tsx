/**
 * ListaProductos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de Productos: encabezado con el total, botón
 *            "Nuevo producto", filtros y la lista (con carga, vacío y
 *            error).
 *
 * POR QUÉ EXISTE: Fase 2 de docs/ERP_APP.md. Solo pinta: los datos y
 *            el filtro vienen de hooks/useProductos.ts.
 *
 * USADO EN:   app/(erp)/productos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { FolderTree, Gift, PackagePlus, Search, Tags } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useDesbordeDerecho } from '@/hooks/useDesbordeDerecho';
import type { Vista } from '@/hooks/useVista';
import type { FiltroProductos } from '@/lib/catalogo';
import { agruparPorCategoria, nombreCategoria } from '@/lib/categorias';
import { cn } from '@/lib/cn';
import { textoHay } from '@/lib/inventario';
import { RUTA_CATEGORIAS, RUTA_COMBOS, RUTA_ETIQUETAS, RUTA_PRODUCTO_NUEVO } from '@/lib/routes';
import type { Producto } from '@/types/catalogo';
import type { Categoria } from '@/types/categorias';
import { EsqueletoLista } from '../EsqueletoLista';
import { BotonAgrupar, GruposCategoria } from '../GruposCategoria';
import { enCascada } from '../movimiento';
import { SelectorVista } from '../SelectorVista';
import { VacioErp } from '../VacioErp';
import { AvisoEdicion, BotonEditar } from '../ModoEdicion';
import { EncabezadoProductos, FilaProducto } from './FilaProducto';
import { FiltrosProductos } from './FiltrosProductos';
import { TarjetaProducto } from './TarjetaProducto';

interface ListaProductosProps {
  total: number;
  productos: Producto[];
  categorias: Categoria[];
  filtro: FiltroProductos;
  isLoading: boolean;
  error: string | null;
  // Existencia por producto (unidad base); null mientras carga.
  existencias: Map<string, number> | null;
  puedeEditar: boolean;
  nuevoId: string | null;
  vista: Vista;
  onVista: (v: Vista) => void;
  // Dividir por categoría y subcategoría.
  agrupar: boolean;
  onAgrupar: (a: boolean) => void;
  onFiltro: (cambio: Partial<FiltroProductos>) => void;
  onReintentar: () => void;
  onArchivar: (id: string, archivar: boolean) => void;
}

function Vacio({ hayProductos, puedeEditar }: { hayProductos: boolean; puedeEditar: boolean }) {
  return (
    <VacioErp
      Icon={hayProductos ? Search : PackagePlus}
      titulo={hayProductos ? 'Nada coincide con su búsqueda' : 'Todavía no hay productos'}
      mensaje={hayProductos ? 'Intente con otra palabra o quite los filtros.' : 'Cree el primero: en 4 pasos queda listo para vender.'}
      accion={!hayProductos && puedeEditar ? (
        <Link href={RUTA_PRODUCTO_NUEVO} className="inline-flex min-h-11 items-center px-3 font-semibold text-primary">Crear producto</Link>
      ) : undefined}
    />
  );
}

function Error({ mensaje, onReintentar }: { mensaje: string; onReintentar: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center">
      <p className="font-semibold text-gold-ink">{mensaje}</p>
      <Button variant="soft" onClick={onReintentar}>Reintentar</Button>
    </div>
  );
}

// editando: el botón de archivar solo sale en modo edición.
function Cuerpo(props: ListaProductosProps & { editando: boolean }) {
  if (props.isLoading) return <EsqueletoLista />;
  if (props.error) return <Error mensaje={props.error} onReintentar={props.onReintentar} />;
  if (props.productos.length === 0) return <Vacio hayProductos={props.total > 0} puedeEditar={props.puedeEditar} />;
  const clase = props.vista === 'lista' ? 'flex flex-col gap-2' : 'grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-3 min-[1800px]:grid-cols-4';
  const Pieza = props.vista === 'lista' ? FilaProducto : TarjetaProducto;
  const pintar = (p: Producto, i: number) => (
    <Pieza key={p.id} producto={p} categoria={nombreCategoria(props.categorias, p.categoriaId)} hay={textoHay(p, props.existencias)} nuevo={p.id === props.nuevoId}
      puedeEditar={props.puedeEditar && props.editando} className={enCascada(i)} onArchivar={(a) => props.onArchivar(p.id, a)} />
  );
  const lista = props.agrupar
    ? <GruposCategoria grupos={agruparPorCategoria(props.productos, (p) => p.categoriaId, props.categorias)} clase={clase} pintar={pintar} />
    : <ul className={clase}>{props.productos.map(pintar)}</ul>;
  if (props.vista !== 'lista') return lista;
  return <div className="flex flex-col gap-2"><EncabezadoProductos conBoton={props.puedeEditar && props.editando} />{lista}</div>;
}

function AccionesSecundarias({ editando, onEditar }: { editando: boolean; onEditar: (e: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const { hayMas, revisar } = useDesbordeDerecho(ref, editando);
  return (
    <div className={cn('relative -mx-1', hayMas && 'after:pointer-events-none after:absolute after:inset-y-0 after:right-1 after:w-8 after:bg-gradient-to-r after:from-transparent after:to-light')}>
      <div ref={ref} onScroll={revisar} className="sin-barra flex snap-x flex-nowrap items-center gap-2 overflow-x-auto px-1 py-0.5 [&_a]:shrink-0 [&_a]:snap-start [&_a]:whitespace-nowrap [&_button]:shrink-0 [&_button]:snap-start [&_button]:whitespace-nowrap">
        <BotonEditar editando={editando} onCambiar={onEditar} />
        <Link href={RUTA_CATEGORIAS} className="inline-flex min-h-11 items-center gap-2 rounded-tile bg-surface px-3.5 text-sm font-semibold text-muted ring-1 ring-line hover:text-dark lg:h-10 lg:min-h-0">
          <FolderTree size={17} aria-hidden /> Categorías
        </Link>
        <Link href={RUTA_ETIQUETAS} className="inline-flex min-h-11 items-center gap-2 rounded-tile bg-surface px-3.5 text-sm font-semibold text-muted ring-1 ring-line hover:text-dark lg:h-10 lg:min-h-0">
          <Tags size={17} aria-hidden /> Etiquetas
        </Link>
        <Link href={RUTA_COMBOS} className="inline-flex min-h-11 items-center gap-2 rounded-tile bg-surface px-3.5 text-sm font-semibold text-muted ring-1 ring-line hover:text-dark lg:h-10 lg:min-h-0">
          <Gift size={17} aria-hidden /> Combos
        </Link>
      </div>
    </div>
  );
}

export function ListaProductos(props: ListaProductosProps) {
  const [editando, setEditando] = useState(false);
  return (
    <div className="flex flex-col gap-3 md:gap-4 lg:gap-5">
      <header className="flex flex-col gap-2.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-muted md:text-sm">{props.isLoading ? 'Cargando…' : `${props.total} producto${props.total === 1 ? '' : 's'}`}</p>
            <h1 className="text-xl font-semibold tracking-tight md:text-2xl">Productos</h1>
          </div>
          {props.puedeEditar && (
            <Link href={RUTA_PRODUCTO_NUEVO} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft sm:w-auto lg:h-10 lg:min-h-0">
              <PackagePlus size={18} aria-hidden /> Nuevo producto
            </Link>
          )}
        </div>
        {props.puedeEditar && <AccionesSecundarias editando={editando} onEditar={setEditando} />}
      </header>
      <AvisoEdicion editando={editando} onCambiar={setEditando} que="los productos (archivar)" />
      <FiltrosProductos filtro={props.filtro} categorias={props.categorias} onCambiar={props.onFiltro}
        acciones={(
          <>
            {props.categorias.length > 0 && <BotonAgrupar activo={props.agrupar} onCambiar={props.onAgrupar} />}
            <SelectorVista vista={props.vista} onCambiar={props.onVista} />
          </>
        )} />
      <Cuerpo {...props} editando={editando} />
    </div>
  );
}
