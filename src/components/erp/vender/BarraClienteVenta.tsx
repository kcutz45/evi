/**
 * BarraClienteVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Bloque de cliente en /vender (barra arriba en móvil e
 *            integrado en la tarjeta derecha en PC) para ver, elegir (F8)
 *            o registrar rápido (+ NIT) al cliente de la venta actual.
 *
 * POR QUÉ EXISTE: Reúne el contexto del cliente dentro de la tarjeta de
 *            cobro en escritorio para equilibrar los dos paneles sin
 *            desperdiciar el ancho en móvil.
 *
 * DEPENDE DE: lib/clientesVenta.ts, lib/cn.ts, types/ventas.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2, UserPlus, UserRound, X } from 'lucide-react';
import { esConsumidorFinal } from '@/lib/clientesVenta';
import { cn } from '@/lib/cn';
import type { ClienteVenta } from '@/types/ventas';

interface BarraClienteVentaProps {
  cliente: ClienteVenta | null;
  confirmado: boolean;
  integrada?: boolean;
  onBuscar: () => void;
  onNuevo: () => void;
  onLimpiar: () => void;
}

interface AccionesClienteProps {
  tieneNombre: boolean;
  integrada: boolean;
  onBuscar: () => void;
  onNuevo: () => void;
  onLimpiar: () => void;
}

function AccionesCliente({ tieneNombre, integrada, onBuscar, onNuevo, onLimpiar }: AccionesClienteProps) {
  return (
    <div className={cn('flex items-center gap-1.5', integrada && 'w-full')}>
      <button type="button" tabIndex={-1} onClick={onBuscar}
        className={cn('inline-flex min-h-11 items-center justify-center gap-1.5 rounded-tile bg-light px-3 text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track lg:min-h-9', integrada && 'flex-1')}>
        <span>{tieneNombre ? 'Cambiar' : 'Elegir cliente'}</span>
        <kbd className="hidden rounded bg-surface px-1 py-0.5 text-xs text-muted ring-1 ring-line lg:inline">F8</kbd>
      </button>
      {tieneNombre ? (
        <button type="button" tabIndex={-1} aria-label="Volver a Consumidor final" onClick={onLimpiar}
          className="grid size-11 flex-none place-items-center rounded-tile bg-light text-muted ring-1 ring-line transition-colors hover:bg-track hover:text-dark lg:size-9">
          <X size={15} aria-hidden />
        </button>
      ) : (
        <button type="button" tabIndex={-1} onClick={onNuevo}
          className="inline-flex min-h-11 flex-none items-center gap-1.5 rounded-tile bg-fuerte px-3 text-xs font-medium text-fuerte-ink transition-colors hover:bg-fuerte-soft lg:min-h-9">
          <UserPlus size={14} aria-hidden />
          <span>+ NIT</span>
        </button>
      )}
    </div>
  );
}

export function BarraClienteVenta({ cliente, confirmado, integrada = false, onBuscar, onNuevo, onLimpiar }: BarraClienteVentaProps) {
  const tieneNombre = !esConsumidorFinal(cliente) && cliente !== null;
  return (
    <section
      aria-label="Cliente de la venta"
      className={cn(
        'flex transition-colors',
        integrada
          ? 'flex-col gap-2.5 border-b border-line pb-3.5'
          : cn(
              'flex-wrap items-center justify-between gap-2.5 rounded-sheet bg-surface px-4 py-2.5 shadow-card ring-1 [@media(max-height:480px)]:gap-2 [@media(max-height:480px)]:px-3 [@media(max-height:480px)]:py-1.5',
              tieneNombre ? 'ring-fuerte/35' : 'ring-line',
            ),
      )}
    >
      <button type="button" tabIndex={-1} onClick={onBuscar} className="flex min-h-11 min-w-[11rem] flex-1 items-center gap-3 text-left lg:min-h-0">
        <span
          className={cn(
            'grid size-10 flex-none place-items-center rounded-tile [@media(max-height:480px)]:size-8',
            tieneNombre ? 'bg-primary text-white' : 'bg-primary-soft text-primary',
          )}
        >
          <UserRound size={17} strokeWidth={1.85} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted">
            <span className="[@media(max-height:480px)]:sr-only">Cliente</span>
            {confirmado && <CheckCircle2 size={12} className="text-mint-dark" aria-hidden />}
          </span>
          <span className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <span className="truncate font-semibold text-dark">{tieneNombre ? cliente.nombre : 'Consumidor final'}</span>
            <span className="font-mono text-xs text-muted">{tieneNombre ? `NIT ${cliente.nit}` : 'NIT CF'}</span>
            {cliente?.listaPrecio && <span className="rounded-full bg-mint-soft px-2 py-0.5 text-xs font-semibold text-mint-ink">Precio {cliente.listaPrecio}</span>}
          </span>
        </span>
      </button>
      <AccionesCliente tieneNombre={tieneNombre} integrada={integrada} onBuscar={onBuscar} onNuevo={onNuevo} onLimpiar={onLimpiar} />
    </section>
  );
}
