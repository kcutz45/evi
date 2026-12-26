/**
 * ListaPedidos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los pedidos por llegar como tarjetas (atrasados primero) y
 *            abajo los anteriores (recibidos, cerrados, anulados)
 *            plegados. Distingue «no se pudieron cargar» (con
 *            reintentar) de «no hay pedidos».
 *
 * POR QUÉ EXISTE: docs/ERP_PEDIDOS.md, paso D: desde el pedido se recibe,
 *            así la entrega ya trae lo pedido. Solo pinta: los datos
 *            vienen de hooks/usePedidos.ts.
 *
 * DEPENDE DE: ./TarjetaPedido.tsx, lib/pedidos.ts, lib/routes.ts
 * USADO EN:   app/(erp)/compras/pedidos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { PackageOpen, Plus, RotateCw } from 'lucide-react';
import Link from 'next/link';
import { VacioErp } from '@/components/erp/VacioErp';
import type { usePedidos } from '@/hooks/usePedidos';
import { TEXTO_ESTADO_PEDIDO } from '@/lib/pedidos';
import { rutaPedidoNuevo } from '@/lib/routes';
import type { Pedido } from '@/types/pedidos';
import { TarjetaPedido } from './TarjetaPedido';

type Pedidos = ReturnType<typeof usePedidos>;

interface ListaPedidosProps {
  p: Pedidos;
  puedePedir: boolean;
  puedeRecibir: boolean;
  onCerrar: (pedido: Pedido) => void;
  onMandar: (pedido: Pedido) => void;
}

function Anteriores({ pedidos }: { pedidos: Pedido[] }) {
  if (pedidos.length === 0) return null;
  return (
    <details className="rounded-tile bg-surface ring-1 ring-line">
      <summary className="flex min-h-11 cursor-pointer items-center px-3.5 py-2 text-sm font-semibold lg:min-h-0">Anteriores ({pedidos.length})</summary>
      <ul className="flex flex-col divide-y divide-line px-3.5 pb-1.5">
        {pedidos.map((x) => (
          <li key={x.id} className="flex flex-wrap items-baseline justify-between gap-2 py-1.5 text-sm">
            <span className="font-medium">{x.proveedor} <span className="text-xs text-muted">{x.numero}</span></span>
            <span className="text-xs font-medium text-muted">{TEXTO_ESTADO_PEDIDO[x.estado]}{x.motivoCierre ? ` · ${x.motivoCierre}` : ''}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Vacio({ puedePedir }: { puedePedir: boolean }) {
  return (
    <VacioErp
      compacto
      Icon={PackageOpen}
      mensaje="No hay pedidos abiertos."
      accion={puedePedir ? (
        <Link href={rutaPedidoNuevo()} className="inline-flex min-h-11 items-center gap-1.5 rounded-tile bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-dark lg:h-9 lg:min-h-0">
          <Plus size={16} aria-hidden /> Hacer un pedido
        </Link>
      ) : undefined}
    />
  );
}

function Cuerpo({ p, puedePedir, puedeRecibir, onCerrar, onMandar }: ListaPedidosProps) {
  if (p.error) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 rounded-tile bg-gold-soft px-4 py-3 text-sm font-medium text-gold-ink">
        <span className="flex-1">No fue posible cargar los pedidos. Revise su conexión.</span>
        <button type="button" onClick={p.recargar} className="inline-flex min-h-11 items-center gap-1.5 rounded-tile bg-surface px-3 font-semibold text-dark ring-1 ring-gold lg:h-10 lg:min-h-0">
          <RotateCw size={16} aria-hidden /> Reintentar
        </button>
      </div>
    );
  }
  if (p.isLoading && p.data.length === 0) {
    return <div className="grid gap-3 xl:grid-cols-2">{[0, 1].map((i) => <div key={i} className="h-44 animate-pulse rounded-sheet bg-surface ring-1 ring-line" />)}</div>;
  }
  if (p.abiertos.length === 0) return <Vacio puedePedir={puedePedir} />;
  return (
    <ul className="grid gap-3 xl:grid-cols-2">
      {p.abiertos.map((x) => <TarjetaPedido key={x.id} pedido={x} hoy={p.hoy} porVariante={p.porVariante} puedePedir={puedePedir} puedeRecibir={puedeRecibir} onCerrar={onCerrar} onMandar={onMandar} />)}
    </ul>
  );
}

export function ListaPedidos(props: ListaPedidosProps) {
  const { p } = props;
  return (
    <section id="por-llegar" aria-labelledby="por-llegar-titulo" className="flex scroll-mt-5 flex-col gap-2.5 rounded-sheet bg-surface p-3 shadow-card ring-1 ring-line md:p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="por-llegar-titulo" className="flex items-center gap-2 text-lg font-semibold">
          <PackageOpen size={20} className="text-primary" aria-hidden /> Pedidos abiertos
        </h2>
        {p.atrasados > 0 ? (
          <span className="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink">{p.atrasados} atrasado{p.atrasados === 1 ? '' : 's'}</span>
        ) : p.abiertos.length > 0 && (
          <span className="tabular text-xs font-medium text-muted">{p.abiertos.length === 1 ? '1 activo' : `${p.abiertos.length} activos`}</span>
        )}
      </div>
      <Cuerpo {...props} />
      <Anteriores pedidos={p.anteriores} />
    </section>
  );
}
