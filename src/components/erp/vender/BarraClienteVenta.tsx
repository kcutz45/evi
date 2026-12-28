/**
 * BarraClienteVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Renglón del cliente en /vender: a nombre de quién va la venta,
 *            su NIT y cómo cambiarlo (F8).
 *
 * POR QUÉ EXISTE: Casi siempre es consumidor final: basta un renglón dentro
 *            de la venta (teléfono) o del cobro (PC), sin tarjeta propia.
 *
 * DEPENDE DE: lib/clientesVenta.ts, types/ventas.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { X } from 'lucide-react';
import { esConsumidorFinal } from '@/lib/clientesVenta';
import type { ClienteVenta } from '@/types/ventas';

interface BarraClienteVentaProps {
  cliente: ClienteVenta | null;
  onBuscar: () => void;
  onLimpiar: () => void;
}

export function BarraClienteVenta({ cliente, onBuscar, onLimpiar }: BarraClienteVentaProps) {
  const conNombre = cliente !== null && !esConsumidorFinal(cliente) ? cliente : null;
  return (
    <section aria-label="Cliente de la venta" className="flex min-h-11 items-center gap-1">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-dark">{conNombre?.nombre ?? 'Consumidor final'}</p>
        {conNombre && (
          <p className="tabular truncate text-xs text-muted">
            NIT {conNombre.nit}{conNombre.listaPrecio ? ` · Precio ${conNombre.listaPrecio}` : ''}
          </p>
        )}
      </div>
      <button type="button" tabIndex={-1} onClick={onBuscar}
        className="inline-flex min-h-11 flex-none items-center gap-1.5 rounded-tile px-2 text-sm font-medium text-primary transition-colors hover:bg-light dark:text-dark">
        {conNombre ? 'Cambiar' : 'Elegir cliente'}
        <kbd className="hidden text-xs font-normal text-muted lg:inline">F8</kbd>
      </button>
      {conNombre && (
        <button type="button" tabIndex={-1} aria-label="Volver a Consumidor final" onClick={onLimpiar}
          className="grid size-11 flex-none place-items-center rounded-tile text-muted transition-colors hover:bg-light hover:text-dark lg:size-9">
          <X size={16} aria-hidden />
        </button>
      )}
    </section>
  );
}
