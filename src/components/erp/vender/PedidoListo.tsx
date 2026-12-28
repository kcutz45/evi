/**
 * PedidoListo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El pedido quedó guardado: número, entrega, anticipo y saldo, con
 *            su comprobante de 80 mm.
 *
 * POR QUÉ EXISTE: No es una venta: decir «cobrado» o «venta» confundiría.
 *
 * DEPENDE DE: Hoja, Button, Ticket80mm, lib/ticketImpresion.ts, lib/pedidosCliente.ts
 * USADO EN:   components/erp/vender/HojaPedido.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2, Printer } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import type { PedidoHecho } from '@/hooks/useCobroVenta';
import { textoDiaLargo } from '@/lib/calendarioPedidos';
import { quedaDebiendo } from '@/lib/fiadoVenta';
import { formatCurrency } from '@/lib/formatCurrency';
import type { ResumenPedido } from '@/lib/resumenVenta';
import { armarTicketDesdeCobro, type EmpresaTicket } from '@/lib/ticketImpresion';
import type { ClienteVenta } from '@/types/ventas';
import { LineaImpresion } from '../impresion/LineaImpresion';
import { ZonaTicket80mm } from './Ticket80mm';

interface PedidoListoProps { pedido: PedidoHecho; cliente: ClienteVenta; empresa: EmpresaTicket; resumen: ResumenPedido; onTerminar: () => void }

export function PedidoListo({ pedido, cliente, empresa, resumen, onTerminar }: PedidoListoProps) {
  const anticipo = pedido.anticipo?.monto ?? 0;
  const saldo = quedaDebiendo(pedido.total, anticipo);
  const entrega = textoDiaLargo(pedido.entrega);
  const ticket = armarTicketDesdeCobro({ empresa, numero: pedido.numero ?? 'Guardado', total: pedido.total, pagos: [], vuelto: 0, cliente, resumen,
    anticipo, pedido: { entrega, nota: pedido.nota || null, saldo } });
  const filas: [string, string][] = [
    ['Cliente', cliente.nombre], ['Entrega', entrega], ['Total', formatCurrency(pedido.total)],
    ...(anticipo > 0 ? [['Anticipo', formatCurrency(anticipo)] as [string, string]] : []), ['Saldo al entregar', formatCurrency(saldo)],
  ];
  return (
    <Hoja centrada titulo="Pedido guardado" onCerrar={onTerminar}>
      <ZonaTicket80mm ticket={ticket} />
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-mint-dark"><CheckCircle2 size={18} strokeWidth={2} aria-hidden /> Mercadería apartada</span>
        <span className="tabular text-xs font-medium text-muted">{pedido.numero}</span>
      </div>
      <dl className="divide-y divide-line border-y border-line text-sm">
        {filas.map(([texto, valor]) => (
          <div key={texto} className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="text-muted">{texto}</dt><dd className="tabular min-w-0 break-words text-right font-semibold text-dark">{valor}</dd>
          </div>
        ))}
      </dl>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button variant="soft" size="lg" icon={<Printer size={16} aria-hidden />} onClick={() => window.print()}>Imprimir comprobante</Button>
        <Button variant="primary" size="lg" onClick={onTerminar} autoFocus>Nueva venta</Button>
      </div>
      <LineaImpresion />
    </Hoja>
  );
}
