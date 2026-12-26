/**
 * ElegirEntrega.tsx
 *
 * PROPÓSITO:  Elegir entre «Compra rápida» (la mercadería ya está) y «Realizar un
 *             pedido» (llegará después).
 * POR QUÉ EXISTE: Es lo primero que se pregunta: el dueño no encontraba cómo hacer un
 *             pedido (26-dic-2026). Cambiar conserva el proveedor y los productos.
 * DEPENDE DE: ElegirTipoCompra.tsx (tipo ModoComprar), lib/cn.ts
 * USADO EN:   compras/comprar/PasosInicio.tsx
 */
'use client';

import { CalendarClock, PackageCheck, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ModoComprar } from './ElegirTipoCompra';

const OPCIONES: { valor: ModoComprar; texto: string; ayuda: string; Icon: LucideIcon }[] = [
  { valor: 'ahora', texto: 'Compra rápida', ayuda: 'La mercadería ya está en su negocio.', Icon: PackageCheck },
  { valor: 'pedido', texto: 'Realizar un pedido', ayuda: 'El proveedor la entregará después.', Icon: CalendarClock },
];

// yaElegida: la persona ya decidió (cambió el tipo o entró por «Nuevo pedido»).
export interface EntregaCompra { valor: ModoComprar; yaElegida: boolean; onCambiar: () => void }

export const textoEntrega = (valor: ModoComprar) => OPCIONES.find((o) => o.valor === valor)?.texto ?? '';

export function ElegirEntrega({ entrega, onListo }: { entrega: EntregaCompra; onListo: () => void }) {
  return (
    <div role="radiogroup" aria-label="Tipo de compra" className="grid grid-cols-2 gap-2">
      {OPCIONES.map(({ valor, texto, ayuda, Icon }) => {
        const elegida = entrega.valor === valor;
        return (
          <button key={valor} type="button" role="radio" aria-checked={elegida} onClick={() => { onListo(); if (!elegida) entrega.onCambiar(); }}
            className={cn('flex min-w-0 flex-col items-start gap-2.5 rounded-card px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-row sm:items-center',
              elegida ? 'bg-primary-soft ring-2 ring-primary' : 'bg-surface ring-1 ring-line hover:ring-dark')}>
            <span className={cn('hidden size-9 flex-none sm:grid place-items-center rounded-full', elegida ? 'bg-primary text-white' : 'bg-light text-muted')}><Icon size={18} aria-hidden /></span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-dark">{texto}</span>
              <span className="block text-xs text-muted">{ayuda}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
