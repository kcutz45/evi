/**
 * ClienteCobro.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: En la ventana de cobro, a nombre de quién sale la venta y el
 *            botón para poner el NIT o cambiar de cliente.
 *
 * POR QUÉ EXISTE: El NIT se pide al pagar. Antes una ventana saltaba con
 *            el primer producto e interrumpía (cliente, 27-dic-2026).
 *
 * DEPENDE DE: lib/clientesVenta.ts
 * USADO EN:   components/erp/vender/HojaCobro.tsx
 * ---------------------------------------------------------------
 */
import { esConsumidorFinal, etiquetaCliente } from '@/lib/clientesVenta';
import type { ClienteVenta } from '@/types/ventas';

interface ClienteCobroProps {
  cliente: ClienteVenta | null;
  ocupado: boolean;
  // null: el cliente ya no se puede cambiar (la entrega de un pedido).
  onCambiar: (() => void) | null;
  // El botón cuando aún no hay cliente.
  elegir?: string;
}

export function ClienteCobro({ cliente, ocupado, onCambiar, elegir = 'Elegir cliente' }: ClienteCobroProps) {
  return (
    <div className="flex items-center gap-3 border-y border-line py-1 [&:not(:has(button))]:py-3">
      <p className="min-w-0 flex-1 text-sm">
        <span className="block break-words font-semibold text-dark">{etiquetaCliente(cliente)}</span>
      </p>
      {onCambiar && <button type="button" disabled={ocupado} onClick={onCambiar}
        className="min-h-11 flex-none rounded-tile px-2 text-sm font-medium text-primary hover:bg-light dark:text-dark disabled:opacity-50 lg:min-h-9">
        {esConsumidorFinal(cliente) ? elegir : 'Cambiar'}
      </button>}
    </div>
  );
}
