/**
 * BandejaProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Bandeja compacta dentro de HojaProducto (multi-sabor) que
 *            muestra todas las combinaciones (presentación + sabor)
 *            acumuladas antes de bajarlas al ticket, con botón [×] por
 *            renglón y cambio rápido de presentación en 1 clic.
 *
 * POR QUÉ EXISTE: Permite mezclar presentaciones en una sola ventana y
 *            corregir al instante («Pasar todo a Docena») si el vendedor
 *            eligió mal la presentación antes de confirmar.
 *
 * DEPENDE DE: lib/bandejaProducto.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/HojaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRightLeft, X } from 'lucide-react';
import { nombrePresentable } from '@/lib/catalogo';
import type { ItemBandeja } from '@/lib/bandejaProducto';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Presentacion } from '@/lib/madreSchemas';

interface BandejaProductoProps {
  items: ItemBandeja[];
  presentaciones: Presentacion[];
  onCambiarTodoA: (presId: string) => void;
  onQuitar: (clave: string) => void;
  onLimpiar: () => void;
}

function ChipItem({ it, onQuitar }: { it: ItemBandeja; onQuitar: () => void }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-tile bg-surface py-1 pl-2.5 pr-1.5 text-xs ring-1 ring-line">
      <span className="tabular font-semibold text-dark">{it.cantidad}×</span>
      <span className="text-muted">{nombrePresentable(it.presentacion.nombre)}</span>
      <span className="font-medium text-dark">· {it.variante.nombre}</span>
      {it.subtotal !== null && <span className="tabular font-medium text-muted">{formatCurrency(it.subtotal)}</span>}
      <button type="button" aria-label={`Quitar ${it.variante.nombre} (${it.presentacion.nombre})`}
        onClick={onQuitar} className="relative grid size-5 place-items-center rounded after:absolute after:-inset-3 text-muted transition-colors after:content-[''] md:after:hidden hover:bg-track hover:text-dark">
        <X size={12} aria-hidden />
      </button>
    </li>
  );
}

export function BandejaProducto({ items, presentaciones, onCambiarTodoA, onQuitar, onLimpiar }: BandejaProductoProps) {
  if (items.length === 0) return null;
  const totalUnidades = items.reduce((a, it) => a + it.unidades, 0);
  const presentes = new Set(items.map((it) => it.presentacion.id));
  const otras = presentaciones.filter((p) => !(presentes.size === 1 && presentes.has(p.id)));
  return (
    <section aria-label="Seleccionado para agregar" className="flex flex-col gap-2 rounded-tile bg-light p-3 ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-medium text-muted">
          Por agregar ({items.length} {items.length === 1 ? 'sabor' : 'sabores'} · {totalUnidades.toLocaleString('en-US')} u)
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {otras.map((p) => (
            <button key={p.id} type="button" tabIndex={-1} onClick={() => onCambiarTodoA(p.id)}
              className="inline-flex h-6 items-center gap-1 rounded-full bg-surface px-2.5 text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track">
              <ArrowRightLeft size={11} aria-hidden /> Pasar todo a {p.nombre.toLowerCase()}
            </button>
          ))}
          <button type="button" tabIndex={-1} onClick={onLimpiar} className="text-muted underline hover:text-dark">Limpiar</button>
        </div>
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((it) => <ChipItem key={it.clave} it={it} onQuitar={() => onQuitar(it.clave)} />)}
      </ul>
    </section>
  );
}
