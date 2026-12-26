/**
 * Interruptor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Interruptor de sí o no con su texto.
 *
 * POR QUÉ EXISTE: El ticket del pedido y la ficha del producto usaban uno cada quien.
 *
 * DEPENDE DE: lib/cn.ts
 * USADO EN:   components/erp/productos/ficha/DisponibleVenta.tsx, compras/pedidos/HojaMandarPedido.tsx
 * ---------------------------------------------------------------
 */
import { cn } from '@/lib/cn';

interface InterruptorProps {
  texto?: string;
  // Nombre para lectores de pantalla: obligatorio si no hay texto.
  etiqueta?: string;
  valor: boolean;
  disabled?: boolean;
  onCambiar: (v: boolean) => void;
}

export function Interruptor({ texto, etiqueta, valor, disabled, onCambiar }: InterruptorProps) {
  return (
    <button type="button" role="switch" aria-checked={valor} aria-label={etiqueta} disabled={disabled} onClick={() => onCambiar(!valor)}
      className="inline-flex min-h-11 flex-none items-center gap-2 rounded-full px-2 text-xs font-semibold text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 lg:min-h-9">
      {texto && <span>{texto}</span>}
      <span className={cn('relative inline-flex h-6 w-11 flex-none items-center rounded-full ring-1 ring-line transition-colors', valor ? 'bg-primary' : 'bg-track')}>
        <span className={cn('inline-block size-4 rounded-full bg-white shadow transition-transform', valor ? 'translate-x-6' : 'translate-x-1')} />
      </span>
    </button>
  );
}
