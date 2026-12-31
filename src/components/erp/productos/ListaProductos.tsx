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

import { FileSpreadsheet, PackagePlus, Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { Vista } from '@/hooks/useVista';
import { useVeExistencias } from '@/hooks/useVeExistencias';
import type { FiltroProductos } from '@/lib/catalogo';
import { agruparPorCategoria, nombreCategoria } from '@/lib/categorias';
import { textoHay } from '@/lib/inventario';
import { filtrarPorEstado, ordenarProductos, type ColumnaOrden, type EstadoLista, type OrdenLista } from '@/lib/listaProductosFiltro';
import { RUTA_IMPORTAR_PRODUCTOS, RUTA_PRODUCTO_NUEVO } from '@/lib/routes';
import type { Producto } from '@/types/catalogo';
import type { Categoria } from '@/types/categorias';
import { EsqueletoLista } from '../EsqueletoLista';
import { BotonAgrupar, GruposCategoria } from '../GruposCategoria';
import { enCascada } from '../movimiento';
import { SelectorVista } from '../SelectorVista';
import { VacioErp } from '../VacioErp';
import { AvisoEdicion, BotonEditar } from '../ModoEdicion';
import { FilaProducto } from './FilaProducto';
import { FiltrosProductos } from './FiltrosProductos';
import { IndicadoresProductos } from './lista/IndicadoresProductos';
import { EncabezadoCompacto } from './lista/PropuestaCompacta';
import { PestanasProductos } from './PestanasProductos';
import { TarjetaProducto } from './TarjetaProducto';

interface ListaProductosProps {
  total: number;
  productos: Producto[];
  categorias: Categoria[];
  filtro: FiltroProductos;
  isLoading: boolean;
  error: string | null;
  // Existencia por producto (unidad base); null mientras carga o sin permiso para verla.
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
      titulo={hayProductos ? 'Nada coincide con su búsqueda' : 'No hay productos registrados'}
      mensaje={hayProductos ? 'Intente con otra palabra o quite los filtros.' : 'Cree un producto para comenzar a vender.'}
      accion={!hayProductos && puedeEditar ? (
        <span className="flex flex-wrap justify-center gap-2">
          <Link href={RUTA_PRODUCTO_NUEVO} className="inline-flex min-h-11 items-center px-3 font-semibold text-primary dark:text-dark">Crear producto</Link>
          <Link href={RUTA_IMPORTAR_PRODUCTOS} className="inline-flex min-h-11 items-center px-3 font-semibold text-primary dark:text-dark">Subir desde Excel</Link>
        </span>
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
  const conExistencias = useVeExistencias();
  const [orden, setOrden] = useState<OrdenLista | null>(null);
  const ordenar = (columna: ColumnaOrden) => setOrden((o) => ({ columna, ascendente: o?.columna === columna ? !o.ascendente : true }));
  if (props.isLoading) return <EsqueletoLista />;
  if (props.error) return <Error mensaje={props.error} onReintentar={props.onReintentar} />;
  if (props.productos.length === 0) return <Vacio hayProductos={props.total > 0} puedeEditar={props.puedeEditar} />;
  const productos = ordenarProductos(props.productos, orden, props.existencias);
  const clase = props.vista === 'lista' ? 'flex flex-col divide-y divide-line overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line' : 'grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-3 min-[1800px]:grid-cols-4';
  const Pieza = props.vista === 'lista' ? FilaProducto : TarjetaProducto;
  const pintar = (p: Producto, i: number) => (
    <Pieza key={p.id} producto={p} categoria={nombreCategoria(props.categorias, p.categoriaId)} hay={textoHay(p, props.existencias)} nuevo={p.id === props.nuevoId}
      puedeEditar={props.puedeEditar && props.editando} className={enCascada(i)} onArchivar={(a) => props.onArchivar(p.id, a)} />
  );
  const lista = props.agrupar
    ? <GruposCategoria grupos={agruparPorCategoria(productos, (p) => p.categoriaId, props.categorias)} clase={clase} pintar={pintar} />
    : <ul className={clase}>{productos.map(pintar)}</ul>;
  if (props.vista !== 'lista') return lista;
  return <div className="flex flex-col gap-2"><EncabezadoCompacto conExistencias={conExistencias} conAccionExtra={props.puedeEditar && props.editando} orden={orden} onOrden={ordenar} />{lista}</div>;
}

export function ListaProductos(props: ListaProductosProps) {
  const [editando, setEditando] = useState(false);
  const conExistencias = useVeExistencias();
  const [estado, setEstado] = useState<EstadoLista>('todos');
  const conDatos = !props.isLoading && !props.error && props.total > 0;
  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <PestanasProductos />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Productos</h1>
        {props.puedeEditar && (
          <div className="flex items-center gap-2">
            <BotonEditar editando={editando} onCambiar={setEditando} />
            <Link href={RUTA_IMPORTAR_PRODUCTOS} aria-label="Subir desde Excel" title="Subir desde Excel" className="inline-flex size-11 items-center justify-center gap-2 whitespace-nowrap rounded-tile text-sm font-medium text-dark ring-1 ring-line hover:bg-track lg:h-10 lg:w-auto lg:px-3.5">
              <FileSpreadsheet size={17} aria-hidden /> <span className="hidden lg:inline">Subir desde Excel</span>
            </Link>
            <Link href={RUTA_PRODUCTO_NUEVO} aria-label="Nuevo producto" className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-tile bg-fuerte px-4 text-sm font-medium text-fuerte-ink hover:bg-fuerte-soft lg:h-10 lg:min-h-0">
              <PackagePlus size={17} aria-hidden /> <span>Nuevo<span className="hidden sm:inline"> producto</span></span>
            </Link>
          </div>
        )}
      </header>
      <AvisoEdicion editando={editando} onCambiar={setEditando} que="los productos (archivar)" />
      {conDatos && <IndicadoresProductos productos={props.productos} existencias={props.existencias} conExistencias={conExistencias} estado={estado} onEstado={setEstado} />}
      <FiltrosProductos filtro={props.filtro} categorias={props.categorias} onCambiar={props.onFiltro}
        acciones={(
          <>
            {props.categorias.length > 0 && <BotonAgrupar activo={props.agrupar} onCambiar={props.onAgrupar} />}
            <SelectorVista vista={props.vista} onCambiar={props.onVista} />
          </>
        )} />
      <Cuerpo {...props} productos={filtrarPorEstado(props.productos, estado, props.existencias)} editando={editando} />
    </div>
  );
}
