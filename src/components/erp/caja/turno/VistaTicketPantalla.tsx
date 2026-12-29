/**
 * VistaTicketPantalla.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Vista previa ordenada y legible en pantalla del ticket
 *            térmico de 80 mm dentro de HojaTicketVenta, sin alterar el
 *            HTML impreso de Ticket80mm.tsx.
 *
 * POR QUÉ EXISTE: Punto 31 de docs/ANTIGRAVITY_TAREAS.md: en celular
 *            el ticket de 80 mm requiere ancho centrado de papel, cada
 *            renglón en 2 líneas y letras de al menos 12 px (text-xs).
 *
 * DEPENDE DE: lib/ticketImpresion.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/caja/turno/HojaTicketVenta.tsx
 * ---------------------------------------------------------------
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import { useAjustesImpresion } from '@/hooks/useAjustesImpresion';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { fechaHoraTicketGT, type DatosTicket80mm } from '@/lib/ticketImpresion';
import type { LineaTicket80mm } from '@/lib/ticketAgrupado';
import { RenglonesVenta } from '../../vender/RenglonesVenta';

function Cabecera({ ticket }: { ticket: DatosTicket80mm }) {
  return (
    <header className="border-b border-dashed border-black/35 pb-2.5 text-center">
      <p className="text-sm font-bold uppercase tracking-tight">{ticket.empresa.nombre}</p>
      <p className="text-xs">NIT: {ticket.empresa.nit}</p>
      <p className="mt-1 text-xs font-medium">Comprobante: {ticket.numero}</p>
      <p className="text-xs">{fechaHoraTicketGT(ticket.fechaIso)}</p>
      {ticket.estado === 'anulada' && (
        <div className="mt-1.5 border border-black px-2 py-1 text-xs font-bold uppercase">
          *** Venta anulada ***
          {ticket.motivoAnulacion && <p className="mt-0.5 text-xs font-normal normal-case">Motivo: {ticket.motivoAnulacion}</p>}
        </div>
      )}
      {ticket.esReimpresion && <p className="mt-1 text-xs font-bold uppercase">*** Reimpresión ***</p>}
    </header>
  );
}

function Filas({ lineas }: { lineas: LineaTicket80mm[] }) {
  return (
    <div className="border-b border-dashed border-black/35 py-2">
      <div className="mb-1 flex justify-between text-xs font-semibold uppercase tracking-wide opacity-60">
        <span>Detalle</span>
        <span>Subtotal</span>
      </div>
      <ul className="flex flex-col divide-y divide-black/15">
        {lineas.map((l, idx) => (
          <li key={`${l.titulo}-${idx}`} className="flex flex-col gap-0.5 py-1.5 first:pt-0.5 last:pb-0.5">
            <p className="break-words text-xs font-semibold leading-snug">{l.titulo}</p>
            {l.renglones ? <RenglonesVenta renglones={l.renglones} /> : (
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="min-w-0 opacity-75">{l.detallePrecio}</span>
                <span className="shrink-0 font-semibold"><CifraTabla monto={l.subtotal} ancho="min-w-[4.5rem]" /></span>
              </div>
            )}
            {l.sabores.map((s, sIdx) => (
              <p key={`${s}-${sIdx}`} className="pl-2 text-xs opacity-80">· {s}</p>
            ))}
            {l.tomar && <p className="break-words text-xs font-medium">{l.tomar}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Pagos({ ticket }: { ticket: DatosTicket80mm }) {
  if (ticket.fiado !== undefined && ticket.fiado > 0) {
    return (
      <>
        <div className="flex justify-between gap-2 text-xs font-bold">
          <span>A crédito (en su cuenta)</span>
          <span><CifraTabla monto={ticket.fiado} ancho="min-w-[4.5rem]" /></span>
        </div>
        {ticket.pagos.filter((p) => p.monto > 0).map((p, i) => (
          <div key={`${p.metodo}-${i}`} className="flex justify-between gap-2 text-xs opacity-80">
            <span>{p.metodo === 'Efectivo' ? 'Pagó' : `Pagó (${p.metodo})`}{p.referencia ? ` (Ref. ${p.referencia})` : ''}</span>
            <span><CifraTabla monto={p.monto} ancho="min-w-[4.5rem]" /></span>
          </div>
        ))}
      </>
    );
  }
  return (
    <>
      {ticket.pagos.map((p, i) => (
        <div key={`${p.metodo}-${i}`} className="flex justify-between gap-2 text-xs opacity-80">
          <span>{p.metodo}{p.referencia ? ` (Ref. ${p.referencia})` : ''}</span>
          <span><CifraTabla monto={p.monto} ancho="min-w-[4.5rem]" /></span>
        </div>
      ))}
      {ticket.efectivoRecibido !== null && (
        <div className="flex justify-between gap-2 text-xs opacity-80">
          <span>Efectivo recibido</span>
          <span><CifraTabla monto={ticket.efectivoRecibido} ancho="min-w-[4.5rem]" /></span>
        </div>
      )}
      {ticket.vuelto > 0 && (
        <div className="flex justify-between gap-2 text-xs font-semibold">
          <span>Vuelto entregado</span>
          <span><CifraTabla monto={ticket.vuelto} ancho="min-w-[4.5rem]" /></span>
        </div>
      )}
    </>
  );
}

export function VistaTicketPantalla({ ticket }: { ticket: DatosTicket80mm }) {
  const angosto = useAjustesImpresion((s) => s.papel) === 58;
  return (
    <article className={cn(angosto ? 'max-w-[220px] p-3' : 'max-w-[304px] p-4', 'mx-auto w-full rounded-tile border border-line bg-white font-mono text-xs leading-snug text-black shadow-card')}>
      <Cabecera ticket={ticket} />
      <div className="border-b border-dashed border-black/35 py-2 text-left text-xs">
        <p className="break-words"><span className="font-semibold">Cliente:</span> {ticket.clienteNombre}</p>
        <p><span className="font-semibold">NIT:</span> {ticket.clienteNit}</p>
      </div>
      <Filas lineas={ticket.lineas} />
      <section className="flex flex-col gap-1 border-b border-dashed border-black/35 py-2.5">
        {ticket.descuento > 0 && (
          <div className="flex justify-between gap-2 text-xs">
            <span>Descuento</span>
            <span><CifraTabla monto={ticket.descuento} prefijo="−" ancho="min-w-[4.5rem]" /></span>
          </div>
        )}
        <div className="flex justify-between gap-2 text-sm font-bold">
          <span>TOTAL</span>
          <span><CifraTabla monto={ticket.total} ancho="min-w-[4.5rem]" /></span>
        </div>
        <Pagos ticket={ticket} />
      </section>
      <footer className="pt-2.5 text-center text-xs opacity-80">
        <p>Comprobante interno de venta</p>
        <p>No sustituye factura (FEL)</p>
        <p className="mt-1 font-semibold">Gracias por su compra</p>
      </footer>
    </article>
  );
}
