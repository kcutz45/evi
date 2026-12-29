/**
 * Ticket80mm.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Comprobante térmico de 58 u 80 mm (no fiscal) para vista previa
 *            en /caja y zona de impresión en <body> al cobrar o reimprimir.
 *
 * POR QUÉ EXISTE: Reutiliza un solo diseño de ticket tanto en «Cobro listo»
 *            (/vender) como al reimprimir desde /caja, mostrando bandas claras
 *            cuando es reimpresión o venta anulada y forzando tinta negra
 *            sobre papel blanco incluso en modo oscuro.
 *
 * DEPENDE DE: lib/ticketImpresion.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/CobroListo.tsx,
 *             components/erp/caja/turno/HojaTicketVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAjustesImpresion } from '@/hooks/useAjustesImpresion';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { fechaHoraTicketGT, type DatosTicket80mm } from '@/lib/ticketImpresion';
import type { LineaTicket80mm } from '@/lib/ticketAgrupado';
import { RenglonesVenta } from './RenglonesVenta';

function CabeceraTicket({ ticket }: { ticket: DatosTicket80mm }) {
  return (
    <header className="border-b border-dashed border-black/40 pb-2 text-center">
      <p className="text-sm font-bold uppercase tracking-tight">{ticket.empresa.nombre}</p>
      <p>NIT: {ticket.empresa.nit}</p>
      <p className="mt-1">{ticket.pedido ? 'Pedido' : 'Comprobante'}: {ticket.numero}</p>
      <p>{fechaHoraTicketGT(ticket.fechaIso)}</p>
      {ticket.empresa.atiende && <p>Atendió: {ticket.empresa.atiende}</p>}
      {ticket.pedido && <p className="mt-1 text-sm font-bold">Entrega: {ticket.pedido.entrega}</p>}
      {ticket.estado === 'anulada' && (
        <div className="mt-1.5 border border-black px-2 py-1 font-bold uppercase">
          *** Venta anulada ***
          {ticket.motivoAnulacion && <p className="mt-0.5 text-[10px] font-normal normal-case">Motivo: {ticket.motivoAnulacion}</p>}
        </div>
      )}
      {ticket.esReimpresion && <p className="mt-1 font-bold uppercase">*** Reimpresión ***</p>}
    </header>
  );
}

function FilasTicket({ lineas }: { lineas: LineaTicket80mm[] }) {
  return (
    <ul className="flex flex-col gap-2.5 border-b border-dashed border-black/40 py-2.5">
      {lineas.map((l, idx) => (
        <li key={`${l.titulo}-${idx}`} className="flex flex-col gap-0.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 break-words font-semibold">{l.titulo}</span>
            {!l.renglones && <span className="shrink-0 font-semibold"><CifraTabla monto={l.subtotal} ancho="min-w-[4.5rem]" /></span>}
          </div>
          {l.renglones && <RenglonesVenta renglones={l.renglones} />}
          {l.detallePrecio && <p className="text-[10px] opacity-75">{l.detallePrecio}</p>}
          {l.sabores.map((s, sIdx) => (
            <p key={`${s}-${sIdx}`} className="pl-2 text-[10px]">· {s}</p>
          ))}
          {l.tomar && <p className="break-words text-[10px] font-semibold">{l.tomar}</p>}
        </li>
      ))}
    </ul>
  );
}

function Renglon({ texto, monto, fuerte = false }: { texto: string; monto: number; fuerte?: boolean }) {
  return (
    <div className={fuerte ? 'flex justify-between gap-2 font-bold' : 'flex justify-between gap-2 text-[10px]'}>
      <span>{texto}</span>
      <span className="shrink-0"><CifraTabla monto={monto} ancho="min-w-[4.5rem]" /></span>
    </div>
  );
}

function PagosFiado({ ticket }: { ticket: DatosTicket80mm }) {
  return (
    <>
      <Renglon fuerte texto="A crédito (queda en su cuenta)" monto={ticket.fiado ?? 0} />
      {ticket.pagos.filter((p) => p.monto > 0).map((p, i) => (
        <div key={`${p.metodo}-${i}`} className="flex justify-between gap-2 text-[10px]">
          <span className="min-w-0 break-words">{p.metodo === 'Efectivo' ? 'Pagó' : `Pagó (${p.metodo})`}{p.referencia ? ` (Ref. ${p.referencia})` : ''}</span>
          <span className="shrink-0"><CifraTabla monto={p.monto} ancho="min-w-[4.5rem]" /></span>
        </div>
      ))}
    </>
  );
}

function PagosTicket({ ticket }: { ticket: DatosTicket80mm }) {
  if (ticket.pedido) return <Renglon fuerte texto="Saldo al entregar" monto={ticket.pedido.saldo} />;
  if (ticket.porRecaudar) return <Renglon fuerte texto="Pendiente de pago" monto={ticket.porRecaudar.monto} />;
  if (ticket.fiado !== undefined && ticket.fiado > 0) return <PagosFiado ticket={ticket} />;
  return (
    <>
      {ticket.pagos.map((p, i) => (
        <div key={`${p.metodo}-${i}`} className="flex justify-between gap-2 text-[10px]">
          <span className="min-w-0 break-words">{p.metodo}{p.referencia ? ` (Ref. ${p.referencia})` : ''}</span>
          <span className="shrink-0"><CifraTabla monto={p.monto} ancho="min-w-[4.5rem]" /></span>
        </div>
      ))}
      {ticket.efectivoRecibido !== null && (
        <>
          <div className="mt-0.5 flex justify-between gap-2 text-[10px]">
            <span>Efectivo recibido</span>
            <span className="shrink-0"><CifraTabla monto={ticket.efectivoRecibido} ancho="min-w-[4.5rem]" /></span>
          </div>
          {ticket.vuelto > 0 && (
            <div className="flex justify-between gap-2 font-semibold">
              <span>Vuelto entregado</span>
              <span className="shrink-0"><CifraTabla monto={ticket.vuelto} ancho="min-w-[4.5rem]" /></span>
            </div>
          )}
        </>
      )}
    </>
  );
}

function TotalesTicket({ ticket }: { ticket: DatosTicket80mm }) {
  return (
    <section className="flex flex-col gap-1 border-b border-dashed border-black/40 py-2">
      {ticket.descuento > 0 && (
        <div className="flex justify-between gap-2">
          <span>Descuento</span>
          <span className="shrink-0"><CifraTabla monto={ticket.descuento} prefijo="−" ancho="min-w-[4.5rem]" /></span>
        </div>
      )}
      <div className="flex justify-between gap-2 text-sm font-bold">
        <span>TOTAL</span>
        <span className="shrink-0"><CifraTabla monto={ticket.total} ancho="min-w-[4.5rem]" /></span>
      </div>
      {(ticket.anticipo ?? 0) > 0 && <Renglon texto="Anticipo" monto={ticket.anticipo ?? 0} />}
      <PagosTicket ticket={ticket} />
    </section>
  );
}

export function VistaTicket80mm({ ticket, angosto = false }: { ticket: DatosTicket80mm; angosto?: boolean }) {
  return (
    <article className={cn('bg-white p-3 font-mono leading-snug text-black', angosto ? 'text-[10px]' : 'text-[11px]')}>
      <CabeceraTicket ticket={ticket} />
      <div className="border-b border-dashed border-black/40 py-1.5 text-left">
        <p className="break-words"><span className="font-semibold">Cliente:</span> {ticket.clienteNombre}</p>
        <p><span className="font-semibold">NIT:</span> {ticket.clienteNit}</p>
        {(ticket.pedido ?? ticket.porRecaudar)?.nota && <p className="break-words"><span className="font-semibold">Nota:</span> {(ticket.pedido ?? ticket.porRecaudar)?.nota}</p>}
      </div>
      <FilasTicket lineas={ticket.lineas} />
      <TotalesTicket ticket={ticket} />
      <footer className="pt-2 text-center text-[10px]">
        <p>{ticket.pedido ? 'Comprobante de pedido' : 'Comprobante interno de venta'}</p>
        <p>No sustituye factura (FEL)</p>
        <p className="mt-1 font-semibold">Gracias por su compra</p>
      </footer>
    </article>
  );
}

export function ZonaTicket80mm({ ticket }: { ticket: DatosTicket80mm }) {
  const [montado, setMontado] = useState(false);
  const { papel, copias } = useAjustesImpresion();
  useEffect(() => setMontado(true), []);
  if (!montado) return null;
  return createPortal(
    <div className="zona-impresion" aria-hidden>
      {Array.from({ length: copias }, (_, i) => (
        <div key={i} className={cn('pagina-ticket', papel === 58 ? 'pagina-ticket-58' : 'pagina-ticket-80')}>
          <VistaTicket80mm ticket={ticket} angosto={papel === 58} />
        </div>
      ))}
    </div>,
    document.body,
  );
}
