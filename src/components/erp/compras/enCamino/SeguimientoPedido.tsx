/**
 * SeguimientoPedido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un pedido que viene hacia la bodega, como el seguimiento de
 *            una paquetería: proveedor, cuándo llega, en qué etapa va
 *            (pedido hecho → en camino → llegó una parte → recibido),
 *            qué trae y el botón para recibirlo.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) previsualizar lo que
 *            viene en tránsito, cada pedido por separado.
 *
 * DEPENDE DE: lib/enCamino.ts, lib/pedidos.ts, lib/formatCurrency.ts, lib/routes.ts
 * USADO EN:   components/erp/compras/enCamino/PantallaEnCamino.tsx
 * ---------------------------------------------------------------
 */
import { Check, PackageCheck } from 'lucide-react';
import Link from 'next/link';
import { textoDia } from '@/lib/calendarioPedidos';
import { cn } from '@/lib/cn';
import { cuandoLlega, ETAPAS, etapaDe } from '@/lib/enCamino';
import { formatCurrency } from '@/lib/formatCurrency';
import { atrasado, progresoPedido, valorPedido } from '@/lib/pedidos';
import { rutaRecibirPedido } from '@/lib/routes';
import type { Producto } from '@/types/catalogo';
import type { Pedido } from '@/types/pedidos';

function Etapas({ actual, tarde }: { actual: number; tarde: boolean }) {
  return (
    <ol className="grid grid-cols-4 gap-1" aria-label={`Etapa: ${ETAPAS[actual]}`}>
      {ETAPAS.map((texto, i) => (
        <li key={texto} className="flex flex-col gap-1.5" aria-current={i === actual ? 'step' : undefined}>
          <span className={cn('h-1.5 rounded-full', i < actual ? 'bg-mint' : i === actual ? (tarde ? 'bg-gold' : 'bg-primary') : 'bg-track')} />
          <span className={cn('flex items-center gap-1 text-xs leading-tight', i === actual ? 'font-semibold text-dark' : 'font-normal text-muted')}>
            {i < actual && <Check size={12} className="shrink-0 text-mint-dark" aria-hidden />}
            {texto}
          </span>
        </li>
      ))}
    </ol>
  );
}

function queTrae(p: Pedido, porVariante: Map<string, Producto>): string {
  const nombres = [...new Set(p.lineas.filter((l) => !l.bonificacion).map((l) => porVariante.get(l.variantId)?.nombre ?? 'Producto archivado'))];
  const primeros = nombres.slice(0, 3).join(', ');
  return nombres.length > 3 ? `${primeros} y ${nombres.length - 3} más` : primeros;
}

interface SeguimientoPedidoProps {
  pedido: Pedido;
  hoy: string;
  porVariante: Map<string, Producto>;
  puedeRecibir: boolean;
}

export function SeguimientoPedido({ pedido, hoy, porVariante, puedeRecibir }: SeguimientoPedidoProps) {
  const tarde = atrasado(pedido, hoy);
  const avance = progresoPedido(pedido);
  return (
    <li className={cn('flex flex-col gap-3.5 rounded-card bg-surface p-4 shadow-card ring-1 md:p-5', tarde ? 'ring-gold' : 'ring-line')}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-dark">{pedido.proveedor || 'Proveedor'}</p>
          <p className="text-xs font-normal text-muted">
            <span className="font-mono">{pedido.numero}</span> · llega el {textoDia(pedido.llega)} · {formatCurrency(valorPedido(pedido))}
          </p>
        </div>
        <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', tarde ? 'bg-gold-soft text-gold-ink' : 'bg-primary-soft text-primary-dark')}>
          {cuandoLlega(pedido, hoy)}
        </span>
      </div>
      <Etapas actual={etapaDe(pedido)} tarde={tarde} />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="min-w-0 text-sm font-normal text-muted">
          <span className="font-medium text-dark">{avance.completos} de {avance.total}</span> productos completos · {queTrae(pedido, porVariante)}
        </p>
        {puedeRecibir && (
          <Link href={rutaRecibirPedido(pedido.id)}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-tile bg-mint px-4 text-sm font-semibold text-mint-ink hover:shadow-glow-mint lg:h-10 lg:min-h-0">
            <PackageCheck size={16} aria-hidden /> Recibir
          </Link>
        )}
      </div>
    </li>
  );
}
