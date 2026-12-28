/**
 * ProductosVista.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Productos para tocar y agregar a la venta, con su precio, lo
 *            que queda y cuántos van ya en el ticket.
 *
 * POR QUÉ EXISTE: Quien no tiene lector veía la pantalla vacía y no sabía
 *            por dónde empezar (cliente, 27-dic-2026).
 *
 * DEPENDE DE: hooks/useProductosVista.ts, lib/productosVista.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx, VentanasVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { PackagePlus } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import type { VistaVenta } from '@/hooks/useProductosVista';
import { cn } from '@/lib/cn';
import { existenciaTotal } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import { precioVista } from '@/lib/productosVista';

interface ProductosVistaProps {
  vista: VistaVenta;
  // Cuántos van en el ticket, por producto.
  enTicket: Record<string, number>;
  onElegir: (p: ProductoMadre) => void;
}

const REJILLA = 'grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))]';

function Tarjeta({ p, lleva, ocupado, onElegir }: { p: ProductoMadre; lleva: number; ocupado: boolean; onElegir: () => void }) {
  const hay = existenciaTotal(p);
  return (
    <li>
      <button type="button" disabled={hay <= 0 || ocupado} onClick={onElegir}
        className={cn('relative flex h-full min-h-24 w-full flex-col justify-between gap-2 rounded-tile bg-surface p-3 text-left ring-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
          lleva > 0 ? 'ring-2 ring-primary' : 'ring-line', hay <= 0 ? 'cursor-not-allowed opacity-50' : 'hover:bg-light')}>
        <span className={cn('line-clamp-2 break-words text-sm font-semibold leading-snug text-dark', lleva > 0 && 'pr-7')}>{p.nombre}</span>
        <span>
          <span className="tabular block text-sm font-medium text-dark">{precioVista(p)}</span>
          <span className="tabular block text-xs text-muted">{hay > 0 ? `Quedan ${hay.toLocaleString('en-US')}` : 'Sin existencia'}</span>
        </span>
        {lleva > 0 && <span className="tabular absolute right-2 top-2 grid h-6 min-w-6 place-items-center rounded-full bg-primary px-1.5 text-xs font-semibold text-white" aria-label={`${lleva} en la venta`}>{lleva}</span>}
      </button>
    </li>
  );
}

function SinProductos() {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <PackagePlus size={26} strokeWidth={1.7} className="text-primary dark:text-dark" aria-hidden />
      <div>
        <p className="font-semibold text-dark">Todavía no hay productos con precio</p>
        <p className="text-sm text-muted">Registre uno o póngale precio para venderlo.</p>
      </div>
      <Link href="/productos" className="inline-flex min-h-11 items-center rounded-tile bg-primary px-4 text-sm font-medium text-white hover:bg-primary-dark">Ir a Productos</Link>
    </div>
  );
}

export function ProductosVista({ vista, enTicket, onElegir }: ProductosVistaProps) {
  const { productos, cargando, error } = vista;
  if (error) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">
        {error} <Button type="button" variant="ghost" onClick={vista.recargar}>Reintentar</Button>
      </div>
    );
  }
  if (productos.length === 0 && cargando) {
    return <ul aria-label="Cargando productos" className={REJILLA}>{[0, 1, 2, 3, 4, 5].map((n) => <li key={n} className="h-24 animate-pulse rounded-tile bg-track" />)}</ul>;
  }
  if (productos.length === 0) return <SinProductos />;
  return (
    <div className="flex flex-col gap-3">
      <ul aria-label="Productos" className={REJILLA}>
        {productos.map((p) => <Tarjeta key={p.productoId} p={p} lleva={enTicket[p.productoId] ?? 0} ocupado={cargando} onElegir={() => onElegir(p)} />)}
      </ul>
      {vista.hayMas && <Button type="button" variant="soft" disabled={cargando} onClick={vista.verMas}>{cargando ? 'Cargando…' : 'Ver más productos'}</Button>}
    </div>
  );
}
