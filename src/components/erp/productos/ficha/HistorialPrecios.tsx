/**
 * HistorialPrecios.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los cambios de precio de venta, del más nuevo al más viejo.
 *
 * POR QUÉ EXISTE: Responde cuándo subió o bajó el precio de un producto.
 *
 * DEPENDE DE: hooks/useHistorialProducto.ts, lib/dates.ts
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { useCambiosPrecio } from '@/hooks/useHistorialProducto';
import { fechaConAnio } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import type { CambioPrecio } from '@/types/historialProducto';
import type { FichaProducto, ListaPrecios } from '@/types/precios';
import { EstadoErp } from '../../EstadoErp';
import { VacioErp } from '../../VacioErp';
import { TARJETA_FICHA } from './estilosFicha';

const RECIENTES = 8;

interface HistorialPreciosProps { companyId: string; ficha: FichaProducto; listas: ListaPrecios[] }

function Fila({ c, que }: { c: CambioPrecio; que: string }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2 text-sm">
      <span className="min-w-0"><span className="block truncate font-semibold">{que}</span><span className="block text-xs text-muted">{fechaConAnio(c.fecha)}</span></span>
      <span className="tabular flex-none text-right">
        {c.anterior === null ? <span className="text-xs text-muted">Primer precio </span> : <span className="text-muted">{formatCurrency(c.anterior)} → </span>}
        <span className="font-semibold">{formatCurrency(c.precio)}</span>
      </span>
    </li>
  );
}

export function HistorialPrecios({ companyId, ficha, listas }: HistorialPreciosProps) {
  const [todos, setTodos] = useState(false);
  const p = ficha.producto;
  const version = ficha.precios.map((x) => x.price).join(',');
  const h = useCambiosPrecio(companyId, p.presentaciones.map((x) => x.id), version);
  const que = (c: CambioPrecio) => [
    p.presentaciones.find((x) => x.id === c.presentacionId)?.nombre,
    p.sabores.find((s) => s.id === c.varianteId)?.nombre,
    listas.find((l) => l.id === c.listaId)?.nombre,
    c.minimo > 1 ? `desde ${c.minimo}` : null,
  ].filter(Boolean).join(' · ');
  return (
    <section className={TARJETA_FICHA} aria-label="Cambios de precio">
      <h2 className="font-semibold">Cambios de precio</h2>
      {h.error ? <EstadoErp tipo="error" titulo="No fue posible cargar los cambios" mensaje={h.error} onReintentar={h.recargar} />
        : h.isLoading && h.data.length === 0 ? <EstadoErp tipo="cargando" />
          : h.data.length === 0 ? <VacioErp compacto mensaje="Todavía no tiene precios." />
            : <ul className="flex flex-col divide-y divide-line">{(todos ? h.data : h.data.slice(0, RECIENTES)).map((c) => <Fila key={c.id} c={c} que={que(c)} />)}</ul>}
      {h.data.length > RECIENTES && (
        <button type="button" onClick={() => setTodos((t) => !t)} className="min-h-11 w-fit rounded-tile px-3 text-sm font-semibold text-primary hover:bg-light lg:min-h-9">
          {todos ? 'Ver menos' : `Ver los ${h.data.length} cambios`}
        </button>
      )}
    </section>
  );
}
