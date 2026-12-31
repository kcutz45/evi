/**
 * PropuestaExistenciasMatriz.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Propuesta 1 para Lista de Existencias (recomendada): tabla
 *            de escritorio con un solo encabezado, una columna numérica por
 *            ubicación, estado claro del mínimo y tarjetas móviles limpias.
 *
 * POR QUÉ EXISTE: Elimina rótulos repetidos fila por fila, evita duplicar
 *            equivalencias y soporta de 1 a 5+ ubicaciones con columna fija.
 *
 * DEPENDE DE: ComunExistencias.tsx, Badge.tsx, lib/formatCurrency.ts,
 *             lib/listaExistenciasVisual.ts, lib/inventario.ts, lib/routes.ts
 * USADO EN:   components/erp/inventario/ListaInventario.tsx (la propuesta elegida en la ronda 13)
 * ---------------------------------------------------------------
 */
import { ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useVeCostos } from '@/hooks/useVeCostos';
import { agruparPorCategoria } from '@/lib/categorias';
import { cn } from '@/lib/cn';
import { nombreBase, textoExistencia } from '@/lib/inventario';
import { estadoMinimo } from '@/lib/listaExistenciasVisual';
import { rutaProducto } from '@/lib/routes';
import type { Categoria } from '@/types/categorias';
import type { Existencia, Ubicacion } from '@/types/inventario';
import { CifraTabla } from '../../CifraTabla';
import { AvisosExtraExistencia, CeldaTablaExistencia, TarjetaMovilExistencia } from './ComunExistencias';

export interface TablaExistenciasProps {
  existencias: Existencia[];
  ubicaciones: Ubicacion[];
  enlaceDe?: (productoId: string) => string;
}

function CeldasUbicaciones({ e, ubicaciones, href }: { e: Existencia; ubicaciones: Ubicacion[]; href: string }) {
  return (
    <>
      {ubicaciones.map((u, idx) => {
        const cant = e.porUbicacion[u.id] ?? 0;
        return (
          <CeldaTablaExistencia key={u.id} href={href} alinear="right" separador={idx === 0} claseExtra="whitespace-nowrap">
            <span className={cn('tabular whitespace-nowrap font-semibold', cant > 0 ? 'text-dark' : 'text-muted-soft')}>
              {cant.toLocaleString('en-US')}
            </span>
          </CeldaTablaExistencia>
        );
      })}
    </>
  );
}

function CeldasMontosMatriz({ e, precio, href }: { e: Existencia; precio: number | null; href: string }) {
  const veCostos = useVeCostos();
  return (
    <>
      {veCostos && <CeldaTablaExistencia href={href} alinear="right" separador claseExtra="whitespace-nowrap">
        {e.costo > 0 ? <CifraTabla monto={e.costo} className="font-medium text-dark" ancho="min-w-[4.75rem]" />
          : <span className={cn('text-xs font-medium', e.total > 0 ? 'text-gold-ink' : 'text-muted')}>{e.total > 0 ? 'Sin costo' : '—'}</span>}
      </CeldaTablaExistencia>}
      <CeldaTablaExistencia href={href} alinear="right" separador={!veCostos} claseExtra="whitespace-nowrap">
        {precio !== null ? <CifraTabla monto={precio} className="font-medium text-dark" ancho="min-w-[4.75rem]" />
          : <span className="text-xs font-medium text-muted">Sin precio</span>}
      </CeldaTablaExistencia>
      {veCostos && <CeldaTablaExistencia href={href} alinear="right" claseExtra="whitespace-nowrap">
        <CifraTabla monto={e.valor} className="text-sm font-semibold text-dark" ancho="min-w-[5.25rem]" />
      </CeldaTablaExistencia>}
      <CeldaTablaExistencia href={href} claseExtra="px-2 text-right">
        <ChevronRight size={16} className="inline-block text-muted-soft" aria-hidden />
      </CeldaTablaExistencia>
    </>
  );
}

function FilaMatriz({ e, ubicaciones, conScroll, href }: { e: Existencia; ubicaciones: Ubicacion[]; conScroll: boolean; href: string }) {
  const base = nombreBase(e.producto).toLowerCase();
  const precio = e.producto.presentaciones.find((p) => p.factor === 1)?.precio ?? null;
  const estado = estadoMinimo(e);
  const textoTotal = textoExistencia(e.total, e.producto);

  return (
    <tr className="group border-b border-line last:border-b-0">
      <CeldaTablaExistencia href={href} fija={conScroll} tabulable ariaLabel={`${e.producto.nombre}: ver producto`}>
        <p className="line-clamp-2 font-semibold leading-snug text-dark">{e.producto.nombre}</p>
        <p className="truncate text-xs text-muted">{e.producto.sku} · por {base}</p>
        <AvisosExtraExistencia e={e} />
      </CeldaTablaExistencia>
      <CeldaTablaExistencia href={href} claseExtra="pr-4">
        <p className={cn('tabular whitespace-nowrap font-semibold', e.total > 0 ? 'text-dark' : 'text-muted-soft')}>{textoTotal.principal}</p>
        {textoTotal.equivalencia && <p className="text-xs text-muted">{textoTotal.equivalencia}</p>}
      </CeldaTablaExistencia>
      <CeldasUbicaciones e={e} ubicaciones={ubicaciones} href={href} />
      <CeldaTablaExistencia href={href} claseExtra="pl-5">
        <div className="flex flex-col items-start gap-0.5 whitespace-nowrap">
          <Badge tone={estado.tono}>{estado.etiqueta}</Badge>
          {estado.detalle && <span className="tabular text-xs text-muted">{estado.detalle}</span>}
        </div>
      </CeldaTablaExistencia>
      <CeldasMontosMatriz e={e} precio={precio} href={href} />
    </tr>
  );
}

export function PropuestaExistenciasMatriz({ existencias, ubicaciones, enlaceDe = rutaProducto }: TablaExistenciasProps) {
  const conScroll = ubicaciones.length > 3;
  const veCostos = useVeCostos();
  return (
    <div className="min-w-0">
      <div className="hidden overflow-x-auto rounded-sheet bg-surface shadow-card ring-1 ring-line lg:block">
        <table className="w-full min-w-[780px] border-collapse text-left">
          <thead>
            <tr className="border-b border-line bg-light text-xs font-medium uppercase tracking-wide text-muted">
              <th className={cn('bg-light px-3 py-2.5', conScroll && 'sticky left-0 z-20 shadow-[2px_0_0_0_var(--color-line)]')}>Producto</th>
              <th className="whitespace-nowrap px-3 py-2.5 pr-4">Existencia</th>
              {ubicaciones.map((u, idx) => (
                <th key={u.id} className={cn('whitespace-nowrap px-3 py-2.5 text-right', idx === 0 && 'border-l border-line')}>
                  {u.nombre}
                </th>
              ))}
              <th className="whitespace-nowrap px-3 py-2.5 pl-5">Estado</th>
              {veCostos && <th className="whitespace-nowrap border-l border-line px-3 py-2.5 text-right">Costo u.</th>}
              <th className={cn('whitespace-nowrap px-3 py-2.5 text-right', !veCostos && 'border-l border-line')}>Precio u.</th>
              {veCostos && <th className="whitespace-nowrap px-3 py-2.5 text-right">Valor</th>}
              <th className="w-8 px-2 py-2.5" aria-hidden />
            </tr>
          </thead>
          <tbody>
            {existencias.map((e) => (
              <FilaMatriz key={e.producto.id} e={e} ubicaciones={ubicaciones} conScroll={conScroll} href={enlaceDe(e.producto.id)} />
            ))}
          </tbody>
        </table>
      </div>

      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2.5 lg:hidden">
        {existencias.map((e) => (
          <TarjetaMovilExistencia key={e.producto.id} e={e} ubicaciones={ubicaciones} href={enlaceDe(e.producto.id)} />
        ))}
      </ul>
    </div>
  );
}

export function GruposTablaExistencias({
  existencias,
  ubicaciones,
  categorias,
}: {
  existencias: Existencia[];
  ubicaciones: Ubicacion[];
  categorias: Categoria[];
}) {
  const grupos = agruparPorCategoria(existencias, (e) => e.producto.categoriaId, categorias);
  return (
    <div className="flex flex-col gap-7">
      {grupos.map((g) => (
        <section key={g.id} aria-label={g.nombre} className="flex flex-col gap-3">
          <h2 className="flex items-baseline gap-2 border-b border-line pb-2 text-lg font-semibold">
            {g.nombre} <span className="text-sm font-medium text-muted">{g.total}</span>
          </h2>
          {g.subgrupos.map((s) => (
            <div key={s.id} className="flex flex-col gap-2">
              {s.nombre && <h3 className="text-sm font-semibold text-muted">{s.nombre} · {s.items.length}</h3>}
              <PropuestaExistenciasMatriz existencias={s.items} ubicaciones={ubicaciones} />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
