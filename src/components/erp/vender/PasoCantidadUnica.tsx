/**
 * PasoCantidadUnica.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso «2. Cantidad» para productos de un solo sabor (Coca
 *            Jumbo, Bom Bom, Galleta María): campo numérico siempre
 *            visible para Tab directo + controles táctiles grandes y
 *            cálculo en vivo con escala de mayoreo.
 *
 * POR QUÉ EXISTE: En un producto sin sabores, el flujo en caja debe ser
 *            Presentación → Enter → escribir número → Enter (o tocar − y +
 *            en pantalla táctil) sin perder la cantidad al cambiar de
 *            presentación. Sin cantidades sugeridas (+5, +10): el dueño no las
 *            quiere, ocupan pantalla.
 *
 * DEPENDE DE: lib/catalogo.ts, lib/formatCurrency.ts, lib/lineasMadre.ts
 * USADO EN:   components/erp/vender/HojaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Minus, Plus } from 'lucide-react';
import { nombrePresentable } from '@/lib/catalogo';
import { tieneMouse } from '@/lib/dispositivo';
import type { CobroPrevisto } from '@/lib/cobroPrevisto';
import { formatCurrency } from '@/lib/formatCurrency';
import { precioDe } from '@/lib/lineasMadre';
import type { Presentacion, ProductoMadre } from '@/lib/madreSchemas';

interface PasoCantidadUnicaProps {
  producto: ProductoMadre;
  pres: Presentacion | undefined;
  cantidad: number;
  maximo: number;
  // El mismo cálculo del ticket.
  previsto: CobroPrevisto;
  autoEnfocar?: boolean;
  onCambiar: (siguiente: number) => void;
}

const STEP = 'grid size-11 flex-none place-items-center rounded-tile bg-light text-dark ring-1 ring-line transition-colors hover:bg-track disabled:opacity-35';

// «Desde 30, cada una a Q0.90»: antes solo se descubría al escribir la cantidad.
function PreciosPorCantidad({ pres }: { pres: Presentacion | undefined }) {
  const rebajas = [...(pres?.precios ?? [])].filter((e) => e.desde > 1).sort((a, b) => a.desde - b.desde);
  if (rebajas.length === 0) return null;
  return <p className="tabular text-sm font-medium text-mint-dark">{rebajas.map((e) => `Desde ${e.desde}: ${formatCurrency(e.precio)} c/u`).join(' · ')}</p>;
}

// A la izquierda, a cómo y cuántas; el total siempre a la derecha (dueño, 28-dic-2026).
function ResumenPrecio({ producto, pres, cantidad, maximo, previsto }: Pick<PasoCantidadUnicaProps, 'producto' | 'pres' | 'cantidad' | 'maximo' | 'previsto'>) {
  const precio = pres && cantidad > 0 ? precioDe(producto, pres, null, cantidad) : null;
  const unidades = (pres?.factor ?? 1) * cantidad;
  const nombre = pres ? nombrePresentable(pres.nombre).toLowerCase() : 'unidad';
  return (
    <div className="flex w-full items-center justify-between gap-4 border-t border-line pt-2.5 sm:ml-auto sm:w-auto sm:border-t-0 sm:pt-0">
      <div className="tabular flex min-w-0 flex-col gap-0.5">
        {precio !== null && !previsto.agrupado && <p className="text-sm font-medium text-dark">{formatCurrency(precio)} cada {nombre}</p>}
        <p className="text-xs text-muted">
          {unidades.toLocaleString('en-US')} {unidades === 1 ? 'unidad' : 'unidades'}
          {' · '}
          <span className={maximo <= 0 ? 'font-medium text-gold-ink' : undefined}>
            {maximo > 0 ? `Hay ${maximo.toLocaleString('en-US')}` : 'Sin existencia'}
          </span>
        </p>
      </div>
      <p className="tabular flex-none text-right text-xl font-semibold tracking-tight text-dark">
        {previsto.total !== null ? formatCurrency(previsto.total) : 'Sin precio'}
      </p>
    </div>
  );
}

export function PasoCantidadUnica({ producto, pres, cantidad, maximo, previsto, autoEnfocar = false, onCambiar }: PasoCantidadUnicaProps) {
  const titulo = producto.presentaciones.length > 1 ? '2. Cantidad' : 'Cantidad';
  const limitar = (n: number) => Math.max(0, Math.min(maximo, n));

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="cantidad-unica-pos" className="text-xs font-medium text-muted">{titulo}</label>
        <span className="hidden text-xs text-muted-soft lg:inline">Ingrese el número · Enter agrega</span>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-sheet bg-surface p-3.5 shadow-card ring-1 ring-line">
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button type="button" tabIndex={-1} aria-label="Quitar uno" disabled={cantidad <= 1}
            onClick={() => onCambiar(limitar(cantidad - 1))} className={STEP}><Minus size={16} aria-hidden /></button>
          <input id="cantidad-unica-pos" type="text" inputMode="numeric" autoComplete="off" autoFocus={autoEnfocar && tieneMouse()}
            value={cantidad === 0 ? '' : String(cantidad)} placeholder="0" aria-label="Cantidad"
            onFocus={(e) => e.target.select()}
            onChange={(e) => onCambiar(limitar(Number(e.target.value.replace(/\D/g, '')) || 0))}
            className="tabular h-11 w-full min-w-0 rounded-tile sm:w-24 bg-light text-center text-lg font-semibold text-dark outline-none ring-1 ring-line focus:ring-2 focus:ring-fuerte" />
          <button type="button" tabIndex={-1} aria-label="Sumar uno" disabled={cantidad >= maximo}
            onClick={() => onCambiar(limitar(cantidad + 1))} className={STEP}><Plus size={16} aria-hidden /></button>
        </div>
        <ResumenPrecio producto={producto} pres={pres} cantidad={cantidad} maximo={maximo} previsto={previsto} />
      </div>
      <PreciosPorCantidad pres={pres} />
      {previsto.agrupado && <p role="status" className="rounded-tile bg-mint-soft px-3.5 py-2.5 text-sm font-medium text-dark">{previsto.agrupado}</p>}
    </section>
  );
}
