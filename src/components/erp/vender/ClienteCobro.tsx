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
import { UserRound } from 'lucide-react';
import { esConsumidorFinal, etiquetaCliente } from '@/lib/clientesVenta';
import type { ClienteVenta } from '@/types/ventas';

export function ClienteCobro({ cliente, ocupado, onCambiar }: { cliente: ClienteVenta | null; ocupado: boolean; onCambiar: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-tile bg-light py-2 pl-3 pr-2 ring-1 ring-line">
      <UserRound size={18} className="flex-none text-primary dark:text-dark" aria-hidden />
      <p className="min-w-0 flex-1 text-sm">
        <span className="block text-xs text-muted">A nombre de</span>
        <span className="block break-words font-semibold text-dark">{etiquetaCliente(cliente)}</span>
      </p>
      <button type="button" disabled={ocupado} onClick={onCambiar}
        className="min-h-11 flex-none rounded-tile bg-surface px-3 text-sm font-medium text-dark ring-1 ring-line hover:bg-track disabled:opacity-50 lg:min-h-9">
        {esConsumidorFinal(cliente) ? 'Agregar NIT' : 'Cambiar'}
      </button>
    </div>
  );
}
