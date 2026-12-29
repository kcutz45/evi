/**
 * TarjetaPedido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un pedido por llegar: proveedor, cuándo llega (o cuánto va
 *            atrasado), una barra de cuánto ya llegó, los productos
 *            pedidos (se despliegan) y las acciones Mandar (WhatsApp),
 *            Recibir y Cerrar o Anular, según lo que ya llegó.
 *
 * POR QUÉ EXISTE: Prueba de usuario con Codex: la tarjeta no decía qué
 *            productos se esperaban y «Cerrar» no anticipaba si anulaba.
 *            Solo pinta.
 *
 * DEPENDE DE: lib/pedidos.ts, lib/calendarioPedidos.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/pedidos/ListaPedidos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronDown, Gift, MessageCircle, PackageCheck } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { textoDia } from '@/lib/calendarioPedidos';
import { formatCurrency } from '@/lib/formatCurrency';
import { textoPago } from '@/lib/pedidoArmado';
import { atrasado, pendienteDe, progresoPedido, valorPedido } from '@/lib/pedidos';
import { rutaRecibirPedido } from '@/lib/routes';
import type { Producto } from '@/types/catalogo';
import type { LineaPedido, Pedido } from '@/types/pedidos';

interface TarjetaPedidoProps {
  pedido: Pedido;
  hoy: string;
  porVariante: Map<string, Producto>;
  puedePedir: boolean;
  puedeRecibir: boolean;
  onCerrar: (pedido: Pedido) => void;
  onMandar: (pedido: Pedido) => void;
}

const BOTON = 'inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-xs font-semibold transition lg:h-8 lg:min-h-0';

function cuando(p: Pedido, hoy: string): string {
  if (atrasado(p, hoy)) return `Atrasado · debía llegar el ${textoDia(p.llega)}`;
  return p.llega === hoy ? 'Llega hoy' : `Llega el ${textoDia(p.llega)}`;
}

// La barra se dibuja con SVG: el ancho cambia y no se usan estilos en línea.
function Barra({ parte, tarde }: { parte: number; tarde: boolean }) {
  const ancho = Math.round(Math.min(1, Math.max(0, parte)) * 100);
  return (
    <svg viewBox="0 0 100 6" preserveAspectRatio="none" className="h-1.5 w-full overflow-hidden rounded-full" aria-hidden>
      <rect width="100" height="6" rx="3" className="fill-light" />
      <rect width={ancho} height="6" rx="3" className={cn('transition-all duration-500', tarde ? 'fill-gold' : 'fill-mint')} />
    </svg>
  );
}

function Linea({ l, porVariante }: { l: LineaPedido; porVariante: Map<string, Producto> }) {
  const p = porVariante.get(l.variantId);
  const pres = p?.presentaciones.find((x) => x.id === l.presentacionId)?.nombre.toLowerCase() ?? '';
  const falta = pendienteDe(l);
  return (
    <li className={cn('flex items-baseline justify-between gap-3 py-1.5 text-sm', l.bonificacion && 'pl-4 text-xs')}>
      <span className="inline-flex min-w-0 items-center gap-1.5 font-medium">
        {l.bonificacion && <Gift size={13} className="flex-none text-mint-dark" aria-hidden />}
        {l.cantidad} {pres} · {p?.nombre ?? 'Producto archivado'}
      </span>
      <span className={cn('flex-none text-xs font-medium', falta === 0 ? 'text-mint-dark' : 'text-muted')}>
        {falta === 0 ? 'Llegó' : l.recibido > 0 ? `Faltan ${falta}` : l.bonificacion ? 'Bonificación' : 'Pendiente'}
      </span>
    </li>
  );
}

function Acciones({ pedido, puedePedir, puedeRecibir, onCerrar, onMandar }: Omit<TarjetaPedidoProps, 'hoy' | 'porVariante'>) {
  const llegoAlgo = pedido.lineas.some((l) => l.recibido > 0);
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {puedePedir && (
        <button type="button" onClick={() => onCerrar(pedido)} className={cn(BOTON, 'text-muted ring-1 ring-line hover:text-dark')}>
          {llegoAlgo ? 'Cerrar faltantes' : 'Anular pedido'}
        </button>
      )}
      {puedePedir && (
        <button type="button" onClick={() => onMandar(pedido)} className={cn(BOTON, 'text-dark ring-1 ring-line hover:ring-dark')}>
          <MessageCircle size={16} aria-hidden /> Enviar
        </button>
      )}
      {puedeRecibir && (
        <Link href={rutaRecibirPedido(pedido.id)} className={cn(BOTON, 'bg-mint text-mint-ink hover:shadow-glow-mint')}>
          <PackageCheck size={16} aria-hidden /> Recibir
        </Link>
      )}
    </div>
  );
}

export function TarjetaPedido({ pedido, hoy, porVariante, puedePedir, puedeRecibir, onCerrar, onMandar }: TarjetaPedidoProps) {
  const tarde = atrasado(pedido, hoy);
  const avance = progresoPedido(pedido);
  return (
    <li className={cn('flex flex-col gap-2 rounded-sheet bg-surface p-3 shadow-card ring-1 transition hover:shadow-float motion-safe:animate-sube', tarde ? 'ring-gold' : 'ring-line')}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight">{pedido.proveedor} <span className="text-xs font-medium text-muted">{pedido.numero}</span></p>
          <p className={cn('text-xs font-medium', tarde ? 'text-gold-ink' : 'text-muted')}>{cuando(pedido, hoy)}</p>
          {pedido.acuerdo && (
            <p className="break-words text-xs text-muted">{[pedido.acuerdo.visitador, `Pago: ${textoPago(pedido.acuerdo.paga)}`].filter(Boolean).join(' · ')}</p>
          )}
        </div>
        <p className="tabular whitespace-nowrap flex-none text-right text-sm font-semibold">{formatCurrency(valorPedido(pedido))}<span className="block text-xs font-normal text-muted">sin IVA</span></p>
      </div>
      <div className="flex flex-col gap-1">
        <Barra parte={avance.parte} tarde={tarde} />
        <p className="text-xs font-medium text-muted">{avance.completos} de {avance.total} producto{avance.total === 1 ? '' : 's'} llegaron</p>
      </div>
      <details className="group rounded-tile bg-light px-3">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between py-2 text-sm font-semibold lg:min-h-0">
          Qué se pidió <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <ul className="divide-y divide-line pb-2">{pedido.lineas.map((l) => <Linea key={l.id} l={l} porVariante={porVariante} />)}</ul>
        {pedido.notas && <p className="pb-2 text-xs font-normal italic text-muted">Nota: «{pedido.notas}»</p>}
      </details>
      <Acciones pedido={pedido} puedePedir={puedePedir} puedeRecibir={puedeRecibir} onCerrar={onCerrar} onMandar={onMandar} />
    </li>
  );
}
