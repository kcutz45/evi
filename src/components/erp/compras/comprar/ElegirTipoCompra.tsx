/**
 * ElegirTipoCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla inicial de «Comprar» con dos tarjetas grandes:
 *            «Ya lo tengo» (compra en el momento) y «Va en camino»
 *            (pedido al proveedor).
 *
 * POR QUÉ EXISTE: Ronda 19 (Punto 99): une Nueva compra y Nuevo pedido
 *            bajo una sola entrada simple del menú Compras.
 *
 * DEPENDE DE: components/erp/CancelarConAviso.tsx, lib/routes.ts
 * USADO EN:   app/(erp)/compras/directa/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRight, ShoppingBag, Truck, type LucideIcon } from 'lucide-react';
import { CancelarConAviso } from '@/components/erp/CancelarConAviso';
import { cn } from '@/lib/cn';
import { RUTA_COMPRAS } from '@/lib/routes';

// 'ruta': se compra fuera y se recibe al llegar (60_compra_en_ruta.sql).
export type ModoComprar = 'ahora' | 'ruta' | 'pedido';

interface ElegirTipoCompraProps {
  puedeDirecta: boolean;
  puedePedir: boolean;
  onElegir: (modo: ModoComprar) => void;
}

function TarjetaModo({ Icon, titulo, subtitulo, destacada, onClick }: {
  Icon: LucideIcon;
  titulo: string;
  subtitulo: string;
  destacada?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group flex min-h-32 w-full flex-col justify-between gap-4 rounded-card p-5 text-left shadow-card ring-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-40',
        destacada
          ? 'bg-primary text-white ring-primary hover:bg-primary-dark'
          : 'bg-surface text-dark ring-line hover:bg-light hover:ring-dark',
      )}
    >
      <span className={cn('grid size-12 place-items-center rounded-tile', destacada ? 'bg-white/15 text-white' : 'bg-primary-soft text-primary')}>
        <Icon size={24} aria-hidden />
      </span>
      <span className="flex w-full items-end justify-between gap-3">
        <span>
          <span className="block text-xl font-semibold tracking-tight">{titulo}</span>
          <span className={cn('mt-0.5 block text-sm', destacada ? 'text-white/85' : 'text-muted')}>{subtitulo}</span>
        </span>
        <ArrowRight size={20} className="flex-none transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </button>
  );
}

export function ElegirTipoCompra({ puedeDirecta, puedePedir, onElegir }: ElegirTipoCompraProps) {
  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Comprar</h1>
        <CancelarConAviso href={RUTA_COMPRAS} sucio={false} />
      </header>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {puedeDirecta && (
          <TarjetaModo Icon={ShoppingBag} titulo="Ya lo tengo" subtitulo="Compra en el momento" destacada onClick={() => onElegir('ahora')} />
        )}
        {puedePedir && (
          <TarjetaModo Icon={Truck} titulo="Va en camino" subtitulo="Pedido al proveedor" onClick={() => onElegir('pedido')} />
        )}
      </div>
    </div>
  );
}
