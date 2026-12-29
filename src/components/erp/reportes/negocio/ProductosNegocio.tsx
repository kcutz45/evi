/**
 * ProductosNegocio.tsx
 *
 * PROPÓSITO:  Productos del período, ordenados por lo más vendido, mayor margen, mayor
 *             ganancia o más frecuentes.
 * POR QUÉ EXISTE: La misma lista contesta «qué se vende más» y «qué me deja más» sin
 *             repetir tablas (dueño, 26-dic-2026).
 * DEPENDE DE: lib/reporteNegocio.ts, components/erp/BuscadorConFiltro.tsx
 * USADO EN:   reportes/negocio/ReporteNegocio.tsx
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { enPlural, sinTildes } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { cantidadConUnidad } from '@/lib/panelHoy';
import { margenDe, ordenarProductos, type OrdenProductos, type ProductoNegocio } from '@/lib/reporteNegocio';
import { rutaProducto } from '@/lib/routes';
import { BuscadorConFiltro } from '../../BuscadorConFiltro';
import { VacioErp } from '../../VacioErp';

const POR_TANDA = 10;
const CIEN = 100;
const COLUMNAS = 'lg:grid lg:grid-cols-[minmax(0,1.6fr)_7rem_6rem_8rem_8rem_9rem] lg:items-center lg:gap-4';

function Margen({ valor }: { valor: number | null }) {
  if (valor === null) return <span className="text-xs text-muted">Sin costo registrado</span>;
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="h-2 min-w-12 flex-1 rounded-full" aria-hidden>
        <rect width={CIEN} height={4} className="fill-track" /><rect width={Math.max(0, Math.min(CIEN, valor))} height={4} className="fill-cielo" />
      </svg>
      <span className="tabular w-11 flex-none text-right text-sm font-semibold">{valor} %</span>
    </span>
  );
}

function Fila({ p, puesto }: { p: ProductoNegocio; puesto: number }) {
  const ganancia = p.costo > 0 ? formatCurrency(p.total - p.costo) : '—';
  return (
    <li className={cn('flex flex-col gap-2 px-4 py-3 md:px-5', COLUMNAS)}>
      <div className="flex min-w-0 items-center gap-3">
        <span className={cn('grid size-8 flex-none place-items-center rounded-full text-xs font-semibold', puesto <= 3 ? 'bg-primary text-white' : 'bg-light text-muted')}>{puesto}</span>
        <div className="min-w-0 flex-1">
          <Link href={rutaProducto(p.id)} className="break-words text-sm font-semibold text-dark underline-offset-2 hover:underline">{p.producto}</Link>
          <p className="text-xs text-muted">{p.categoria}<span className="lg:hidden"> · {cantidadConUnidad(p.unidades, p.unidad)} · {p.ventas} {enPlural(p.ventas, 'venta')}</span></p>
        </div>
        <span className="flex-none text-sm font-semibold lg:hidden"><CifraTabla monto={p.total} /></span>
      </div>
      <span className="tabular hidden text-sm text-muted lg:block">{cantidadConUnidad(p.unidades, p.unidad)}</span>
      <span className="tabular hidden text-sm text-muted lg:block">{p.ventas} {enPlural(p.ventas, 'venta')}</span>
      <span className="hidden text-sm font-semibold lg:block"><CifraTabla monto={p.total} /></span>
      <span className="tabular hidden text-right text-sm font-semibold text-mint-dark lg:block">{ganancia}</span>
      <div className="flex items-center gap-3 pl-11 lg:block lg:pl-0">
        <div className="min-w-0 flex-1"><Margen valor={margenDe(p)} /></div>
        {p.costo > 0 && <span className="tabular flex-none text-xs font-semibold text-mint-dark lg:hidden">+{ganancia}</span>}
      </div>
    </li>
  );
}

export function ProductosNegocio({ productos }: { productos: ProductoNegocio[] }) {
  const [orden, setOrden] = useState<OrdenProductos>('vendido');
  const [texto, setTexto] = useState('');
  const [visibles, setVisibles] = useState(POR_TANDA);
  const q = sinTildes(texto.trim());
  const lista = ordenarProductos(productos, orden).filter((p) => sinTildes(`${p.producto} ${p.categoria}`).includes(q));
  return (
    <section aria-label="Productos" className="flex min-w-0 flex-col overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between md:px-5">
        <h2 className="text-base font-semibold tracking-tight md:text-lg">Productos</h2>
        <div className="md:w-[26rem] print:hidden">
          <BuscadorConFiltro etiqueta="Buscar producto" placeholder="Producto" texto={texto} onTexto={setTexto} filtro={orden} onFiltro={setOrden} opciones={[
            { valor: 'vendido', texto: 'Más vendidos' }, { valor: 'margen', texto: 'Mayor margen' }, { valor: 'ganancia', texto: 'Mayor ganancia' }, { valor: 'frecuencia', texto: 'Más frecuentes' },
          ]} />
        </div>
      </div>
      <div className={cn('hidden border-y border-line bg-light px-5 py-2.5 text-xs font-medium text-muted', COLUMNAS)}>
        <span>Producto</span><span>Cantidad</span><span>Frecuencia</span><span className="text-right">Vendido</span><span className="text-right">Ganancia</span><span>Margen</span>
      </div>
      {lista.length === 0 ? <VacioErp compacto Icon={Search} mensaje="Ningún producto coincide." /> : (
        <ol className="divide-y divide-line border-t border-line lg:border-t-0">{lista.slice(0, visibles).map((p, i) => <Fila key={p.id} p={p} puesto={i + 1} />)}</ol>
      )}
      {lista.length > visibles && <button type="button" onClick={() => setVisibles((v) => v + POR_TANDA)} className="min-h-11 border-t border-line text-sm font-semibold text-primary hover:bg-light dark:text-dark print:hidden">Ver más</button>}
    </section>
  );
}
