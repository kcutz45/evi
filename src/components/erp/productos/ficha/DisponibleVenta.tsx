/**
 * DisponibleVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Qué presentaciones se pueden vender: un interruptor general y uno por cada una.
 *
 * POR QUÉ EXISTE: Hay productos que por un tiempo no se venden, o que se compran por caja y solo se venden por bolsa, sin archivarlos.
 *
 * DEPENDE DE: components/ui/Interruptor.tsx, components/ui/Badge.tsx, lib/formatCurrency.ts
 * USADO EN:   components/erp/productos/ficha/ResumenFicha.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Interruptor } from '@/components/ui/Interruptor';
import { formatCurrency } from '@/lib/formatCurrency';
import { nombreBase } from '@/lib/inventario';
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import type { PresentacionProducto, Producto } from '@/types/catalogo';
import { TARJETA_FICHA } from './estilosFicha';

interface DisponibleVentaProps {
  producto: Producto;
  puedeEditar: boolean;
  onCambiar: (presentaciones: string[], vendible: boolean) => Promise<void>;
}

interface RenglonProps { p: PresentacionProducto; base: string; puedeEditar: boolean; enviando: boolean; onCambiar: (v: boolean) => void }

function Renglon({ p, base, puedeEditar, enviando, onCambiar }: RenglonProps) {
  return (
    <li className="flex min-h-11 items-center justify-between gap-3 py-1.5">
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{nombrePresentable(p.nombre)}</span>
        {p.factor !== 1 && <span className="block text-xs text-muted">{p.factor} {enPlural(p.factor, base)}</span>}
      </span>
      <span className="flex flex-none items-center gap-2">
        <span className={p.precio === null ? 'text-sm font-medium text-gold-ink' : 'tabular text-sm font-semibold'}>{p.precio === null ? 'Sin precio' : formatCurrency(p.precio)}</span>
        {puedeEditar
          ? <Interruptor etiqueta={`Vender por ${p.nombre}`} valor={p.vendible} disabled={enviando} onCambiar={onCambiar} />
          : !p.vendible && <Badge tone="gold">No se vende</Badge>}
      </span>
    </li>
  );
}

export function DisponibleVenta({ producto, puedeEditar, onCambiar }: DisponibleVentaProps) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pres = producto.presentaciones;
  const alguna = pres.some((p) => p.vendible);
  const cambiar = async (ids: string[], vendible: boolean) => {
    setEnviando(true);
    setError(null);
    try {
      await onCambiar(ids, vendible);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible cambiar la disponibilidad.');
    } finally {
      setEnviando(false);
    }
  };
  const todas = (v: boolean) => void cambiar(pres.filter((p) => p.vendible !== v).map((p) => p.id), v);
  return (
    <section className={TARJETA_FICHA} aria-label="Disponible para la venta">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="font-semibold">Disponible para la venta</h2>
        {puedeEditar
          ? <Interruptor texto={alguna ? 'Sí' : 'No'} etiqueta="Disponible para la venta" valor={alguna} disabled={enviando} onCambiar={todas} />
          : <Badge tone={alguna ? 'mint' : 'gold'}>{alguna ? 'Sí' : 'No'}</Badge>}
      </div>
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <ul className="flex flex-col divide-y divide-line">
        {pres.map((p) => <Renglon key={p.id} p={p} base={nombreBase(producto).toLowerCase()} puedeEditar={puedeEditar} enviando={enviando} onCambiar={(v) => void cambiar([p.id], v)} />)}
      </ul>
    </section>
  );
}
