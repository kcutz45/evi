/**
 * AvisoPedidoArmado.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Avisa que ya hay un pedido sin enviar con ese proveedor, o que el que se abrió ya no está.
 *
 * POR QUÉ EXISTE: Dos personas podrían armar lo mismo sin saberlo.
 *
 * DEPENDE DE: hooks/usePedidoArmado.ts, lib/pedidoArmado.ts
 * USADO EN:   FlujoPedido
 * ---------------------------------------------------------------
 */
import { ClipboardList } from 'lucide-react';
import Link from 'next/link';
import type { PedidoEnCurso } from '@/hooks/usePedidoArmado';
import { detalleArmado } from '@/lib/pedidoArmado';
import { rutaContinuarPedido } from '@/lib/routes';

export function AvisoPedidoArmado({ armado }: { armado: PedidoEnCurso }) {
  if (armado.yaNoEsta) {
    return <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">Ese pedido ya se envió o se descartó. Puede empezar uno nuevo.</p>;
  }
  if (!armado.otro) return null;
  return (
    <section aria-label="Pedido sin enviar" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-tile bg-primary-soft px-3.5 py-2.5 ring-1 ring-primary/30">
      <ClipboardList size={18} className="flex-none text-primary dark:text-dark" aria-hidden />
      <p className="min-w-[12rem] flex-1 break-words text-sm text-dark">
        <span className="font-semibold">{armado.otro.proveedor} tiene un pedido sin enviar.</span> <span className="text-muted">{detalleArmado(armado.otro)}</span>
      </p>
      <Link href={rutaContinuarPedido(armado.otro.id)} className="inline-flex min-h-11 items-center rounded-tile bg-surface px-3.5 text-sm font-semibold text-dark ring-1 ring-line hover:ring-dark lg:h-9 lg:min-h-0">
        Continuarlo
      </Link>
    </section>
  );
}
