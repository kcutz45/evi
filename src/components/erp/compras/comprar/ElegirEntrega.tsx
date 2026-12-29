/**
 * ElegirEntrega.tsx
 *
 * PROPÓSITO:  Elegir entre registrar una compra (ya está en el local), realizar una
 *             compra (se compra fuera y va en camino) y realizar un pedido (la entrega el proveedor).
 * POR QUÉ EXISTE: Es lo primero que se pregunta: el dueño no encontraba cómo hacer un
 *             pedido (26-dic-2026). Cambiar conserva el proveedor y los productos.
 * DEPENDE DE: ElegirTipoCompra.tsx (tipo ModoComprar), lib/cn.ts
 * USADO EN:   compras/comprar/PasosInicio.tsx
 */
'use client';

import { CalendarClock, PackageCheck, Truck, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ModoComprar } from './ElegirTipoCompra';

const OPCIONES: { valor: ModoComprar; texto: string; ayuda: string; Icon: LucideIcon }[] = [
  { valor: 'ahora', texto: 'Registrar una compra', ayuda: 'La mercadería ya está en su negocio.', Icon: PackageCheck },
  { valor: 'ruta', texto: 'Realizar una compra', ayuda: 'Compra fuera y la recibe al llegar.', Icon: Truck },
  { valor: 'pedido', texto: 'Realizar un pedido', ayuda: 'El proveedor la entregará después.', Icon: CalendarClock },
];

// Lo que el rol puede hacer; pronto: la base todavía no tiene ese tipo (falta correr el SQL 60).
export interface TiposCompra { puede: ModoComprar[]; pronto: ModoComprar[] }

// yaElegida: la persona ya decidió (cambió el tipo o entró por «Nuevo pedido»).
export interface EntregaCompra extends TiposCompra { valor: ModoComprar; yaElegida: boolean; onCambiar: (valor: ModoComprar) => void }

export const textoEntrega = (valor: ModoComprar) => OPCIONES.find((o) => o.valor === valor)?.texto ?? '';

export function ElegirEntrega({ entrega, onListo }: { entrega: EntregaCompra; onListo: () => void }) {
  const visibles = OPCIONES.filter((o) => entrega.puede.includes(o.valor) || entrega.pronto.includes(o.valor));
  return (
    <div role="radiogroup" aria-label="Tipo de compra" className={cn('grid grid-cols-1 gap-2', visibles.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
      {visibles.map(({ valor, texto, ayuda, Icon }) => {
        const elegida = entrega.valor === valor;
        const pronto = entrega.pronto.includes(valor);
        return (
          <button key={valor} type="button" role="radio" aria-checked={elegida} disabled={pronto} onClick={() => { onListo(); if (!elegida) entrega.onCambiar(valor); }}
            className={cn('flex min-w-0 items-center gap-2.5 rounded-card px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              elegida ? 'bg-primary-soft ring-2 ring-primary' : 'bg-surface ring-1 ring-line enabled:hover:ring-dark', pronto && 'cursor-not-allowed bg-light')}>
            <span className={cn('grid size-9 flex-none place-items-center sm:hidden 2xl:grid rounded-full', elegida ? 'bg-primary text-white' : 'bg-light text-muted')}><Icon size={18} aria-hidden /></span>
            <span className="min-w-0">
              <span className={cn('block text-sm font-semibold', pronto ? 'text-muted' : 'text-dark')}>{texto}</span>
              <span className="block text-xs text-muted">{pronto ? 'Próximamente.' : ayuda}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
