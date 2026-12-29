/**
 * HojaMandarPedido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja «Mandar pedido»: el ticket en imagen (con interruptor
 *            «Con precios» apagado por defecto), el mensaje ya escrito,
 *            el WhatsApp del proveedor y los botones «Mandar ticket»,
 *            «Copiar» y «Abrir WhatsApp».
 *
 * POR QUÉ EXISTE: ERP_PEDIDOS.md, parte C y Ronda 19 (Punto 102). Se
 *            abre sola al guardar un pedido y desde «Mandar» en cada
 *            pedido por llegar. EVI no envía solo: WhatsApp se abre con
 *            el texto o el ticket se comparte/descarga como PNG.
 *
 * DEPENDE DE: lib/mensajePedido.ts, hooks/useCompartirTicket.ts,
 *             ./TicketPedido.tsx, ./datosTicketPedido.ts,
 *             components/ui/Hoja.tsx, components/ui/Input.tsx
 * USADO EN:   app/(erp)/compras/pedidos/page.tsx,
 *             app/(erp)/compras/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, Copy, Image as ImageIcon, MessageCircle } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { useCompartirTicket } from '@/hooks/useCompartirTicket';
import { Interruptor } from '@/components/ui/Interruptor';
import { cn } from '@/lib/cn';
import { ayudaNumero, enlaceWhatsApp, textoPedido } from '@/lib/mensajePedido';
import { separaIva } from '@/lib/proveedores';
import type { Producto } from '@/types/catalogo';
import type { Proveedor } from '@/types/compras';
import type { Pedido } from '@/types/pedidos';
import { armarDatosTicket } from './datosTicketPedido';
import { TicketPedido } from './TicketPedido';

interface HojaMandarPedidoProps {
  pedido: Pedido;
  proveedor: Proveedor | undefined;
  porVariante: Map<string, Producto>;
  empresa: string;
  // true = recién guardado: el título lo celebra.
  nuevo: boolean;
  onCerrar: () => void;
}

const BOTON = 'inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-tile px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

function Mensaje({ texto, onTexto }: { texto: string; onTexto: (t: string) => void }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-muted">Mensaje (puede cambiarlo)</label>
      <textarea id={id} value={texto} onChange={(e) => onTexto(e.target.value)} rows={4}
        className="resize-y rounded-tile bg-light px-3.5 py-2.5 text-base lg:text-sm font-normal leading-relaxed text-dark outline-none ring-1 ring-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" />
    </div>
  );
}

interface BloqueTicketProps {
  conPrecios: boolean; onConPrecios: (v: boolean) => void;
  ticketRef: ReturnType<typeof useCompartirTicket>['ref']; pedido: Pedido; empresa: string;
  datos: ReturnType<typeof armarDatosTicket>; resultado: ReturnType<typeof useCompartirTicket>['resultado']; error: string | null;
}

function BloqueTicket({ conPrecios, onConPrecios, ticketRef, pedido, empresa, datos, resultado, error }: BloqueTicketProps) {
  return (
    <section className="flex flex-col gap-2.5 rounded-tile bg-light p-3 ring-1 ring-line">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-dark">Ticket en imagen</span>
        <Interruptor texto="Con precios" valor={conPrecios} onCambiar={onConPrecios} />
      </div>
      <div className="overflow-hidden rounded-tile bg-track/50 p-2">
        <TicketPedido ref={ticketRef} negocio={empresa} numero={pedido.numero} fecha={datos.fecha} proveedor={pedido.proveedor}
          esperado={datos.esperado} lineas={datos.lineas} conPrecios={conPrecios} total={datos.total} nota={pedido.notas}
          className="mx-auto max-h-64 w-auto max-w-full rounded-lg shadow-card" />
      </div>
      {resultado === 'bajado' && <p className="text-xs font-medium text-primary">Quedó en Descargas, adjúntelo en WhatsApp.</p>}
      {resultado === 'compartido' && <p className="text-xs font-medium text-mint-dark">Ticket compartido.</p>}
      {error && <p role="alert" className="text-xs font-medium text-gold-ink">{error}</p>}
    </section>
  );
}

// Copiar sirve si se lo mandan por otro lado (SMS, Messenger) o desde la computadora.
function useCopiar(texto: string) {
  const [copiado, setCopiado] = useState(false);
  const copiar = () => {
    void navigator.clipboard.writeText(texto).then(() => setCopiado(true), () => setCopiado(false));
  };
  return { copiado, copiar, olvidar: () => setCopiado(false) };
}

export function HojaMandarPedido({ pedido, proveedor, porVariante, empresa, nuevo, onCerrar }: HojaMandarPedidoProps) {
  const [texto, setTexto] = useState(() => textoPedido({ pedido, porVariante, empresa, contacto: pedido.acuerdo?.visitador ?? proveedor?.contacto ?? null }));
  const [telefono, setTelefono] = useState(() => pedido.acuerdo?.telefono ?? proveedor?.telefono ?? '');
  const [conPrecios, setConPrecios] = useState(false);
  const { copiado, copiar, olvidar } = useCopiar(texto);
  const ticket = useCompartirTicket(`Pedido ${pedido.numero}`);
  const datos = useMemo(() => armarDatosTicket(pedido, porVariante, separaIva(proveedor)), [pedido, porVariante, proveedor]);
  const ayuda = ayudaNumero(telefono);
  return (
    <Hoja titulo={nuevo ? 'Pedido guardado: envíelo' : 'Enviar pedido'} subtitulo={`${pedido.numero} · ${pedido.proveedor}`} onCerrar={onCerrar}>
      <BloqueTicket conPrecios={conPrecios} onConPrecios={setConPrecios} ticketRef={ticket.ref} pedido={pedido}
        empresa={empresa} datos={datos} resultado={ticket.resultado} error={ticket.error} />
      <Input label={pedido.acuerdo?.telefono ? `WhatsApp de ${pedido.acuerdo.visitador}` : 'WhatsApp del proveedor'} inputMode="tel" placeholder="5555 5555" value={telefono} onChange={(e) => setTelefono(e.target.value)}
        hint={ayuda.mal ? undefined : ayuda.texto} error={ayuda.mal ? ayuda.texto : undefined} />
      <Mensaje texto={texto} onTexto={(t) => { setTexto(t); olvidar(); }} />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => void ticket.mandar()} disabled={ticket.enviando}
          className={cn(BOTON, 'bg-primary text-white hover:bg-primary-dark disabled:opacity-60 sm:col-span-2')}>
          <ImageIcon size={18} aria-hidden /> {ticket.enviando ? 'Preparando…' : 'Enviar ticket'}
        </button>
        <button type="button" onClick={copiar} className={cn(BOTON, 'bg-surface text-dark ring-1 ring-line hover:ring-dark')}>
          {copiado ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />} {copiado ? 'Copiado' : 'Copiar'}
        </button>
        <a href={enlaceWhatsApp(telefono, texto)} target="_blank" rel="noopener noreferrer" className={cn(BOTON, 'bg-mint text-mint-ink hover:shadow-glow-mint')}>
          <MessageCircle size={18} aria-hidden /> Abrir WhatsApp
        </a>
      </div>
    </Hoja>
  );
}
