/**
 * HoyPedidos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo de hoy como tarjetas de acción: a quién le toca pedir
 *            («Armar pedido»), a dónde ir a comprar y quién llega
 *            («Recibir» su pedido, o recibir sin pedido).
 *
 * POR QUÉ EXISTE: Antes eran etiquetas sin acción. Cada tarjeta lleva al
 *            siguiente paso. Si hoy no toca nada pero hay atrasados, lo
 *            dice (prueba de usuario con Codex). Solo pinta.
 *
 * DEPENDE DE: lib/calendarioPedidos.ts, lib/routes.ts
 * USADO EN:   components/erp/compras/pedidos/CalendarioPedidos.tsx
 * ---------------------------------------------------------------
 */
import { ArrowRight, ClipboardList, ShoppingBasket, Sun, Truck } from 'lucide-react';
import Link from 'next/link';
import { VacioErp } from '@/components/erp/VacioErp';
import { cn } from '@/lib/cn';
import { TEXTO_FORMA, type EventoPedido } from '@/lib/calendarioPedidos';
import { RUTA_RECIBIR, rutaPedidoNuevo, rutaRecibirPedido } from '@/lib/routes';
import type { Pedido } from '@/types/pedidos';

interface HoyPedidosProps {
  eventos: EventoPedido[];
  abiertos: Pedido[];
  atrasados: number;
  puedePedir: boolean;
  puedeRecibir: boolean;
}

const ACCION = 'inline-flex min-h-11 flex-none items-center gap-1.5 rounded-tile px-3 text-xs font-semibold transition lg:h-8 lg:min-h-0';

function Accion({ e, abiertos, puedePedir, puedeRecibir }: { e: EventoPedido } & Omit<HoyPedidosProps, 'eventos' | 'atrasados'>) {
  if (e.tipo === 'llega') {
    if (!puedeRecibir) return null;
    const suyo = abiertos.find((p) => p.proveedorId === e.proveedorId);
    return (
      <Link href={suyo ? rutaRecibirPedido(suyo.id) : RUTA_RECIBIR} className={cn(ACCION, 'bg-mint text-mint-ink hover:shadow-glow-mint')}>
        Recibir <ArrowRight size={16} aria-hidden />
      </Link>
    );
  }
  if (e.forma === 'mercado' || !puedePedir) return null;
  return (
    <Link href={rutaPedidoNuevo(e.proveedorId)} className={cn(ACCION, 'bg-primary text-white hover:shadow-glow-primary')}>
      Armar pedido <ArrowRight size={16} aria-hidden />
    </Link>
  );
}

function detalle(e: EventoPedido, abiertos: Pedido[]): string {
  if (e.tipo === 'pedir') return TEXTO_FORMA[e.forma].pedir;
  const suyo = abiertos.find((p) => p.proveedorId === e.proveedorId);
  return suyo ? `Entrega el pedido ${suyo.numero}` : 'Entrega programada sin pedido previo';
}

function TarjetaEventoHoy({ e, abiertos, puedePedir, puedeRecibir }: { e: EventoPedido } & Omit<HoyPedidosProps, 'eventos' | 'atrasados'>) {
  const llega = e.tipo === 'llega';
  const Icon = llega ? Truck : e.forma === 'mercado' ? ShoppingBasket : ClipboardList;
  return (
    <li className={cn('flex flex-wrap items-center gap-2.5 rounded-tile p-2.5 motion-safe:animate-sube', llega ? 'bg-mint-soft' : 'bg-primary-soft')}>
      <span className={cn('grid size-8 flex-none place-items-center rounded-tile bg-surface', llega ? 'text-mint-ink dark:text-mint-dark' : 'text-primary')}>
        <Icon size={16} aria-hidden />
      </span>
      <span className="min-w-[10rem] flex-1">
        <span className="block text-xs font-medium uppercase tracking-wide text-muted">{llega ? 'Llega' : e.forma === 'mercado' ? 'Ir a comprar' : 'Pedir'}</span>
        <span className="block text-sm font-semibold leading-tight">{e.proveedor}</span>
        <span className="block text-xs font-normal text-muted">{detalle(e, abiertos)}</span>
      </span>
      <Accion e={e} abiertos={abiertos} puedePedir={puedePedir} puedeRecibir={puedeRecibir} />
    </li>
  );
}

export function HoyPedidos(props: HoyPedidosProps) {
  const { eventos, abiertos, atrasados } = props;
  return (
    <section id="hoy" aria-labelledby="hoy-titulo" className="flex scroll-mt-5 flex-col gap-2.5 rounded-sheet bg-surface p-3 shadow-card ring-1 ring-line md:p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="hoy-titulo" className="flex items-center gap-2 text-lg font-semibold"><Sun size={20} className="text-gold" aria-hidden /> Para hoy</h2>
        {eventos.length > 0 && <span className="tabular text-xs font-medium text-muted">{eventos.length === 1 ? '1 pendiente' : `${eventos.length} pendientes`}</span>}
      </div>
      {eventos.length === 0 && (
        <VacioErp
          compacto
          mensaje={(
            <>
              Hoy no toca pedir ni llega nada.{atrasados > 0 && <> Pero tiene <a href="#por-llegar" className="text-gold-ink underline">{atrasados === 1 ? '1 pedido atrasado' : `${atrasados} pedidos atrasados`}</a>.</>}
            </>
          )}
        />
      )}
      <ul className="flex flex-col gap-2">
        {eventos.map((e) => (
          <TarjetaEventoHoy key={`${e.tipo}-${e.proveedorId}`} e={e} abiertos={abiertos} puedePedir={props.puedePedir} puedeRecibir={props.puedeRecibir} />
        ))}
      </ul>
    </section>
  );
}
