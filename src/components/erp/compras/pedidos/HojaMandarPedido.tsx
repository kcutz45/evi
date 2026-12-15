/**
 * HojaMandarPedido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja «Mandar pedido»: el mensaje ya escrito (se puede
 *            cambiar), el WhatsApp del proveedor y los botones «Abrir
 *            WhatsApp» y «Copiar».
 *
 * POR QUÉ EXISTE: ERP_PEDIDOS.md, parte C. Se abre sola al guardar un
 *            pedido y desde «Mandar» en cada pedido por llegar. EVI no
 *            envía nada: WhatsApp se abre con el texto y el dueño toca
 *            enviar. Solo pinta; el texto lo arma lib/mensajePedido.ts.
 *
 * DEPENDE DE: lib/mensajePedido.ts, components/ui/Hoja.tsx, components/ui/Input.tsx
 * USADO EN:   app/(erp)/compras/pedidos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, Copy, MessageCircle } from 'lucide-react';
import { useId, useState } from 'react';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { ayudaNumero, enlaceWhatsApp, textoPedido } from '@/lib/mensajePedido';
import type { Producto } from '@/types/catalogo';
import type { Proveedor } from '@/types/compras';
import type { Pedido } from '@/types/pedidos';

interface HojaMandarPedidoProps {
  pedido: Pedido;
  proveedor: Proveedor | undefined;
  porVariante: Map<string, Producto>;
  empresa: string;
  // true = recién guardado: el título lo celebra.
  nuevo: boolean;
  onCerrar: () => void;
}

const BOTON = 'inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-tile px-4 text-sm font-semibold transition';

function Mensaje({ texto, onTexto }: { texto: string; onTexto: (t: string) => void }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-muted">Mensaje (podés cambiarlo)</label>
      <textarea id={id} value={texto} onChange={(e) => onTexto(e.target.value)} rows={10}
        className="resize-y rounded-tile bg-light px-3.5 py-3 text-sm font-normal leading-relaxed text-dark outline-none ring-1 ring-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" />
    </div>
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
  const [texto, setTexto] = useState(() => textoPedido({ pedido, porVariante, empresa, contacto: proveedor?.contacto ?? null }));
  const [telefono, setTelefono] = useState(proveedor?.telefono ?? '');
  const { copiado, copiar, olvidar } = useCopiar(texto);
  const ayuda = ayudaNumero(telefono);
  return (
    <Hoja titulo={nuevo ? 'Pedido guardado: mandalo' : 'Mandar pedido'} subtitulo={`${pedido.numero} · ${pedido.proveedor}`} onCerrar={onCerrar}>
      <Input label="WhatsApp del proveedor" inputMode="tel" placeholder="5555 5555" value={telefono} onChange={(e) => setTelefono(e.target.value)}
        hint={ayuda.mal ? undefined : ayuda.texto} error={ayuda.mal ? ayuda.texto : undefined} />
      <Mensaje texto={texto} onTexto={(t) => { setTexto(t); olvidar(); }} />
      <p className="text-xs font-normal text-muted">EVI no lo manda solo: se abre WhatsApp con el mensaje escrito y vos tocás enviar.</p>
      <div className="flex flex-col gap-2 sm:flex-row">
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
