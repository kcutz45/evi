/**
 * PasoCantidadUnica.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso «2. Cantidad» para productos de un solo sabor (Coca
 *            Jumbo, Bom Bom, Galleta María): campo numérico siempre
 *            visible para Tab directo + controles táctiles grandes y
 *            cálculo en vivo con escala de mayoreo.
 *
 * POR QUÉ EXISTE: En un producto sin sabores, el flujo en caja debe ser
 *            Presentación → Tab → escribir número → Enter (o tocar −/+/+5
 *            en pantalla táctil) sin perder la cantidad al cambiar de
 *            presentación.
 *
 * DEPENDE DE: lib/cn.ts, lib/formatCurrency.ts, lib/lineasMadre.ts
 * USADO EN:   components/erp/vender/HojaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Minus, Plus } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import { tieneMouse } from '@/lib/dispositivo';
import { formatCurrency } from '@/lib/formatCurrency';
import { precioDe } from '@/lib/lineasMadre';
import type { Presentacion, ProductoMadre } from '@/lib/madreSchemas';

interface PasoCantidadUnicaProps {
  producto: ProductoMadre;
  pres: Presentacion | undefined;
  cantidad: number;
  maximo: number;
  autoEnfocar?: boolean;
  onCambiar: (siguiente: number) => void;
}

const STEP = 'grid size-11 flex-none place-items-center rounded-tile bg-light text-dark ring-1 ring-line transition-colors hover:bg-track disabled:opacity-35';
const RAPIDOS = [1, 5, 10] as const;

function ResumenPrecio({ producto, pres, cantidad, maximo }: {
  producto: ProductoMadre; pres: Presentacion | undefined; cantidad: number; maximo: number;
}) {
  const precio = pres && cantidad > 0 ? precioDe(producto, pres, null, cantidad) : null;
  const total = precio !== null ? precio * cantidad : null;
  const unidades = (pres?.factor ?? 1) * cantidad;
  const plural = pres?.nombre.toLowerCase() ?? 'unidad';
  return (
    <div className="flex w-full items-baseline justify-between gap-2 border-t border-line pt-2.5 text-left sm:ml-auto sm:w-auto sm:flex-col sm:border-t-0 sm:pt-0 sm:text-right">
      <p className="tabular text-lg font-semibold tracking-tight text-dark">
        {total !== null ? formatCurrency(total) : 'Sin precio'}
      </p>
      <p className="tabular text-xs text-muted">
        {precio !== null && cantidad > 1 ? `${formatCurrency(precio)} c/${plural} · ` : ''}
        {unidades.toLocaleString('en-US')} {unidades === 1 ? 'unidad' : 'unidades'}
        {' · '}
        <span className={maximo <= 0 ? 'font-medium text-gold-ink' : undefined}>
          {maximo > 0 ? `Hay ${maximo.toLocaleString('en-US')}` : 'Sin existencia'}
        </span>
      </p>
    </div>
  );
}

export function PasoCantidadUnica({ producto, pres, cantidad, maximo, autoEnfocar = false, onCambiar }: PasoCantidadUnicaProps) {
  const titulo = producto.presentaciones.length > 1 ? '2. Cantidad' : 'Cantidad';
  const limitar = (n: number) => Math.max(0, Math.min(maximo, n));
  const alTeclear = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') { e.preventDefault(); onCambiar(limitar(cantidad + 1)); }
    if (e.key === 'ArrowDown') { e.preventDefault(); onCambiar(limitar(cantidad - 1)); }
  };

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="cantidad-unica-pos" className="text-xs font-medium text-muted">{titulo}</label>
        <span className="hidden text-xs text-muted-soft lg:inline">Escribí el número o ↑ ↓ · Enter agrega</span>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-card bg-surface p-3.5 ring-1 ring-line">
        <div className="flex items-center gap-2">
          <button type="button" tabIndex={-1} aria-label="Quitar uno" disabled={cantidad <= 1}
            onClick={() => onCambiar(limitar(cantidad - 1))} className={STEP}><Minus size={16} aria-hidden /></button>
          <input id="cantidad-unica-pos" type="text" inputMode="numeric" autoComplete="off" autoFocus={autoEnfocar && tieneMouse()}
            value={cantidad === 0 ? '' : String(cantidad)} placeholder="0" aria-label="Cantidad"
            onFocus={(e) => e.target.select()} onKeyDown={alTeclear}
            onChange={(e) => onCambiar(limitar(Number(e.target.value.replace(/\D/g, '')) || 0))}
            className="tabular h-11 w-24 rounded-tile bg-light text-center text-lg font-semibold text-dark outline-none ring-1 ring-line focus:ring-2 focus:ring-fuerte" />
          <button type="button" tabIndex={-1} aria-label="Sumar uno" disabled={cantidad >= maximo}
            onClick={() => onCambiar(limitar(cantidad + 1))} className={STEP}><Plus size={16} aria-hidden /></button>
        </div>
        <div className="flex items-center gap-1.5">
          {RAPIDOS.map((r) => (
            <button key={r} type="button" tabIndex={-1} disabled={cantidad + r > maximo}
              onClick={() => onCambiar(limitar(cantidad + r))}
              className="tabular h-9 rounded-tile bg-light px-2.5 text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track disabled:opacity-35">
              +{r}
            </button>
          ))}
        </div>
        <ResumenPrecio producto={producto} pres={pres} cantidad={cantidad} maximo={maximo} />
      </div>
    </section>
  );
}
