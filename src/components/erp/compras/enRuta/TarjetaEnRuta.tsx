/**
 * TarjetaEnRuta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tarjeta compacta de un pedido en ruta: proveedor, total, cuándo
 *            llega y la línea de seguimiento. Al tocarla se abre su detalle.
 *
 * POR QUÉ EXISTE: Las tarjetas anteriores eran grandes y no dejaban ver cómo
 *            iba el pedido (dueño, 26-dic-2026). Los botones de recibir
 *            viven en el detalle.
 *
 * DEPENDE DE: lib/comprasEnRuta.ts, SeguimientoRuta.tsx
 * USADO EN:   components/erp/compras/enRuta/PantallaEnRuta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useVeCostos } from '@/hooks/useVeCostos';
import { enPlural } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { esAtrasadaRuta, etiquetaLlegadaRuta, TEXTO_PAGO_RUTA, type CompraEnRuta } from '@/lib/comprasEnRuta';
import { fechaCorta } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { Avatar } from '../../ficha/Avatar';
import { SeguimientoRuta } from './SeguimientoRuta';

export function EtiquetaLlegada({ compra, hoy }: { compra: CompraEnRuta; hoy: string }) {
  return (
    <span className={cn('flex-none whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', esAtrasadaRuta(compra, hoy) ? 'bg-gold-soft text-gold-ink' : 'bg-primary-soft text-primary dark:text-dark')}>
      {etiquetaLlegadaRuta(compra.fechaEsperada, hoy)}
    </span>
  );
}

export function TarjetaEnRuta({ compra, hoy, elegida, onElegir }: { compra: CompraEnRuta; hoy: string; elegida: boolean; onElegir: () => void }) {
  const n = compra.productos.length;
  const veCostos = useVeCostos();
  return (
    <li>
      <button type="button" onClick={onElegir} aria-label={`Ver ${compra.numero} de ${compra.proveedor}`}
        className={cn('flex w-full min-w-0 flex-col gap-3 rounded-sheet bg-surface p-4 text-left shadow-card transition-shadow hover:shadow-float focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
          elegida ? 'ring-1 ring-line lg:ring-2 lg:ring-primary' : 'ring-1 ring-line')}>
        <span className="flex w-full items-start gap-3">
          <Avatar nombre={compra.proveedor} />
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm font-semibold text-dark">{compra.proveedor}</span>
            <span className="block text-xs text-muted">{compra.numero} · {n} {enPlural(n, 'producto')}{compra.origen === 'compra_directa' && ` · ${TEXTO_PAGO_RUTA[compra.estadoPago]}`}</span>
          </span>
          <EtiquetaLlegada compra={compra} hoy={hoy} />
        </span>
        <span className="block w-full"><SeguimientoRuta actual={compra.etapa} tarde={esAtrasadaRuta(compra, hoy)} /></span>
        <span className="flex w-full items-end justify-between gap-3 text-xs text-muted">
          <span>{compra.origen === 'compra_directa' ? 'Compra' : 'Pedido'}<span className="block text-sm font-medium text-dark">{fechaCorta(compra.fechaCompra, hoy)}</span></span>
          <span className="text-center">Entrega<span className="block text-sm font-medium text-dark">{fechaCorta(compra.fechaEsperada, hoy)}</span></span>
          {veCostos && <span className="text-right">Total<span className="tabular block text-sm font-semibold text-dark">{formatCurrency(compra.total)}</span></span>}
        </span>
      </button>
    </li>
  );
}
