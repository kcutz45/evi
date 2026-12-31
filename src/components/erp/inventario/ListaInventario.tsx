/**
 * ListaInventario.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de Inventario: resumen (valor, con existencia,
 *            sin costo, bajos), filtros y la lista de existencias, con
 *            carga, vacío y error.
 *
 * POR QUÉ EXISTE: Fase 3 de docs/ERP_APP.md. Solo pinta: datos y
 *            filtro vienen de hooks/useInventario.ts.
 *
 * USADO EN:   app/(erp)/inventario/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Boxes, PackageOpen, Search, } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import type { FiltroInventario } from '@/hooks/useInventario';
import { useVeCostos } from '@/hooks/useVeCostos';
import type { Vista } from '@/hooks/useVista';
import { agruparPorCategoria } from '@/lib/categorias';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { ICONO_MOVIMIENTO } from './iconosMovimiento';
import { NOMBRE_MOVIMIENTO } from '@/lib/movimientoInventario';
import { RUTA_INVENTARIO_INICIAL, RUTA_LOTES_PENDIENTES, rutaMovimiento } from '@/lib/routes';
import type { Categoria } from '@/types/categorias';
import type { Existencia, TipoMovimiento, Ubicacion } from '@/types/inventario';
import { EsqueletoLista } from '../EsqueletoLista';
import { GruposCategoria } from '../GruposCategoria';
import { VacioErp } from '../VacioErp';
import { enCascada } from '../movimiento';
import { FiltrosInventario } from './FiltrosInventario';
import { TarjetaExistencia } from './TarjetaExistencia';
import { GruposTablaExistencias, PropuestaExistenciasMatriz } from './lista/PropuestaExistenciasMatriz';

interface ListaInventarioProps {
  existencias: Existencia[];
  ubicaciones: Ubicacion[];
  resumen: { valor: number; conExistencia: number; sinCosto: number; bajos: number };
  filtro: FiltroInventario;
  isLoading: boolean;
  error: string | null;
  puedeCargar: boolean;
  // Ajuste, merma o traslado: los que el rol puede hacer.
  tipos: TipoMovimiento[];
  // Hay productos con inventario aunque el filtro no muestre ninguno.
  hayProductos: boolean;
  onFiltro: (cambio: Partial<FiltroInventario>) => void;
  // Cuadrícula (tarjetas como de venta) o lista.
  vista: Vista;
  onVista: (v: Vista) => void;
  categorias: Categoria[];
  // Dividir por categoría y subcategoría.
  agrupar: boolean;
  onAgrupar: (a: boolean) => void;
  // Lotes que entraron sin código ni fecha (0 = no se muestra el aviso).
  pendientes: number;
  onReintentar: () => void;
  // «¿Desde dónde vende?»: solo para quien configura la empresa.
  dondeVende?: ReactNode;
}

function Acciones({ puedeCargar, tipos }: Pick<ListaInventarioProps, 'puedeCargar' | 'tipos'>) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="sin-barra flex snap-x flex-nowrap gap-2 overflow-x-auto py-0.5 [&_a]:shrink-0 [&_a]:snap-start [&_a]:whitespace-nowrap">
        {tipos.map((t) => {
          const Icono = ICONO_MOVIMIENTO[t];
          return (
            <Link key={t} href={rutaMovimiento(t)} className="inline-flex min-h-11 items-center gap-2 rounded-tile bg-surface px-3.5 text-sm font-semibold ring-1 ring-line hover:ring-primary lg:h-10 lg:min-h-0">
              <Icono size={17} aria-hidden /> {NOMBRE_MOVIMIENTO[t]}
            </Link>
          );
        })}
      </div>
      {puedeCargar && (
        <Link href={RUTA_INVENTARIO_INICIAL} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft lg:h-10 lg:min-h-0">
          <Boxes size={17} aria-hidden /> Inventario inicial
        </Link>
      )}
    </div>
  );
}

// valor null: todavía carga. Un 0 aquí se leería como «no hay nada».
function Cifra({ titulo, valor }: { titulo: string; valor: string | null }) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-0.5 overflow-hidden rounded-tile bg-surface p-2.5 shadow-card ring-1 ring-line sm:p-3 md:rounded-sheet md:p-4">
      <p className="truncate text-xs font-medium uppercase leading-snug tracking-wide text-muted">{titulo}</p>
      <p className="tabular whitespace-nowrap text-base font-semibold tracking-tight text-dark min-[360px]:text-lg md:text-xl">
        {valor ?? <><span aria-hidden className="inline-block h-[0.8em] w-20 max-w-full rounded bg-track align-middle motion-safe:animate-pulse" /><span className="sr-only">Cargando</span></>}
      </p>
    </div>
  );
}

function Cifras({ resumen: r, isLoading, error, hayProductos, veCostos }: Pick<ListaInventarioProps, 'resumen' | 'isLoading' | 'error' | 'hayProductos'> & { veCostos: boolean }) {
  const ver = (valor: string) => {
    if (isLoading) return null;
    return error && !hayProductos ? '—' : valor;
  };
  return (
    <div aria-busy={isLoading} className={cn('grid grid-cols-2 gap-2 md:gap-3', veCostos && 'lg:grid-cols-4')}>
      {veCostos && <Cifra titulo="Vale el inventario" valor={ver(formatCurrency(r.valor))} />}
      <Cifra titulo="Con existencia" valor={ver(String(r.conExistencia))} />
      {veCostos && <Cifra titulo="Sin costo" valor={ver(String(r.sinCosto))} />}
      <Cifra titulo="Bajos o agotados" valor={ver(String(r.bajos))} />
    </div>
  );
}

function Vacio({ hayDatos, puedeCargar }: { hayDatos: boolean; puedeCargar: boolean }) {
  return (
    <VacioErp
      Icon={hayDatos ? Search : PackageOpen}
      titulo={hayDatos ? 'Nada coincide con su búsqueda' : 'No hay productos registrados'}
      mensaje={hayDatos ? 'Intente con otra palabra o quite los filtros.' : 'Cree sus productos y registre el inventario inicial.'}
      accion={!hayDatos && puedeCargar ? <Link href={RUTA_INVENTARIO_INICIAL} className="inline-flex min-h-11 items-center px-3 font-semibold text-primary lg:min-h-0">Cargar inventario inicial</Link> : undefined}
    />
  );
}

function Cuerpo(props: ListaInventarioProps) {
  if (props.isLoading) return <EsqueletoLista />;
  if (props.error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center">
        <p className="font-semibold text-gold-ink">{props.error}</p>
        <Button variant="soft" onClick={props.onReintentar}>Reintentar</Button>
      </div>
    );
  }
  if (props.existencias.length === 0) return <Vacio hayDatos={props.hayProductos} puedeCargar={props.puedeCargar} />;
  if (props.vista === 'lista') {
    return props.agrupar
      ? <GruposTablaExistencias existencias={props.existencias} ubicaciones={props.ubicaciones} categorias={props.categorias} />
      : <PropuestaExistenciasMatriz existencias={props.existencias} ubicaciones={props.ubicaciones} />;
  }
  const clase = 'grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4';
  const pintar = (e: Existencia, i: number) => (
    <TarjetaExistencia key={e.producto.id} existencia={e} ubicaciones={props.ubicaciones} className={enCascada(i)} />
  );
  if (props.agrupar) {
    const grupos = agruparPorCategoria(props.existencias, (e) => e.producto.categoriaId, props.categorias);
    return <GruposCategoria grupos={grupos} clase={clase} pintar={pintar} />;
  }
  return <ul className={clase}>{props.existencias.map(pintar)}</ul>;
}

export function ListaInventario(props: ListaInventarioProps) {
  const veCostos = useVeCostos();
  return (
    <div className="flex flex-col gap-3 md:gap-5">
      <header className="flex flex-col gap-2.5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-muted md:text-sm">{veCostos ? 'Existencias y costo' : 'Existencias'}</p>
          <h1 className="text-xl font-semibold tracking-tight md:text-2xl">Inventario</h1>
        </div>
        <Acciones puedeCargar={props.puedeCargar} tipos={props.tipos} />
      </header>
      <Cifras resumen={props.resumen} isLoading={props.isLoading} error={props.error} hayProductos={props.hayProductos} veCostos={veCostos} />
      {props.pendientes > 0 && (
        <Link href={RUTA_LOTES_PENDIENTES} className="flex items-center justify-between gap-3 rounded-card bg-gold-soft px-4 py-3 text-sm font-semibold text-gold-ink hover:brightness-95">
          <span>{props.pendientes} lote{props.pendientes === 1 ? '' : 's'} sin registrar: falta el código y el vencimiento.</span>
          <span className="font-semibold underline">Registrar</span>
        </Link>
      )}
      {props.dondeVende}
      <FiltrosInventario filtro={props.filtro} ubicaciones={props.ubicaciones} categorias={props.categorias} vista={props.vista} agrupar={props.agrupar}
        onFiltro={props.onFiltro} onVista={props.onVista} onAgrupar={props.onAgrupar} />
      <Cuerpo {...props} />
    </div>
  );
}
