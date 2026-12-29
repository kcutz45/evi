/**
 * HojaCerrarPedido.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana para cerrar un pedido cuando lo que falta ya no va
 *            a llegar: explica qué pasa, pide el motivo y muestra el
 *            resultado en la misma ventana.
 *
 * POR QUÉ EXISTE: Sin esto, un pedido del que solo llegó una parte (o
 *            nada) se queda «por llegar» para siempre. Solo pinta: el
 *            envío lo hace hooks/usePedidos.ts.
 *
 * DEPENDE DE: components/ui/Hoja.tsx, ../anular/MotivoAnular.tsx, lib/pedidos.ts
 * USADO EN:   app/(erp)/compras/pedidos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Hoja } from '@/components/ui/Hoja';
import { formatCurrency } from '@/lib/formatCurrency';
import { faltanPagadas, valorPendiente } from '@/lib/pedidos';
import type { Pedido } from '@/types/pedidos';
import { cn } from '@/lib/cn';
import { ListoAnular, MotivoAnular, motivoCorto, PUNTO_ANULAR } from '../anular/MotivoAnular';

// Los motivos de siempre: un toque y listo (se pueden cambiar).
const MOTIVOS = ['El proveedor ya no tenía', 'El proveedor no vino', 'Se pidió por error', 'Ya no lo necesitamos'];

function MotivosRapidos({ motivo, onMotivo }: { motivo: string; onMotivo: (m: string) => void }) {
  return (
    <div role="group" aria-label="Motivos frecuentes" className="flex flex-wrap gap-2">
      {MOTIVOS.map((m) => (
        <button key={m} type="button" onClick={() => onMotivo(m)} aria-pressed={motivo === m}
          className={cn('min-h-11 rounded-full px-3 text-xs font-medium ring-1 lg:h-9 lg:min-h-0', motivo === m ? 'bg-primary text-white ring-primary' : 'bg-surface ring-line hover:ring-dark')}>
          {m}
        </button>
      ))}
    </div>
  );
}

function queSePierde(pedido: Pedido, llegoAlgo: boolean): string {
  if (!llegoAlgo) return 'No llegó nada: el pedido queda anulado.';
  // Ya comprada (60_compra_en_ruta.sql): lo que no llega se pierde.
  if (pedido.seguimiento?.factura) return `Lo que ya llegó se queda. Lo que falta (${formatCurrency(valorPendiente(pedido))}) se registra como pérdida.`;
  const faltan = faltanPagadas(pedido);
  return `Lo que ya llegó se queda. ${faltan === 1 ? 'El producto que falta deja' : `Los ${faltan} productos que faltan dejan`} de esperarse.`;
}

interface HojaCerrarPedidoProps {
  pedido: Pedido;
  cerrando: boolean;
  error: string | null;
  onCerrarPedido: (motivo: string) => Promise<boolean>;
  onCerrar: () => void;
}

export function HojaCerrarPedido({ pedido, cerrando, error, onCerrarPedido, onCerrar }: HojaCerrarPedidoProps) {
  const [motivo, setMotivo] = useState('');
  const [intento, setIntento] = useState(false);
  const [listo, setListo] = useState(false);
  const llegoAlgo = pedido.lineas.some((l) => l.recibido > 0);
  const enviar = () => {
    setIntento(true);
    if (motivoCorto(motivo) || cerrando || listo) return;
    void onCerrarPedido(motivo.trim()).then(setListo);
  };
  const subtitulo = `${pedido.numero} · ${pedido.proveedor}`;
  if (listo) {
    return (
      <Hoja titulo={llegoAlgo ? 'Pedido cerrado' : 'Pedido anulado'} subtitulo={subtitulo} onCerrar={onCerrar}>
        <ListoAnular titulo={llegoAlgo ? 'Pedido cerrado correctamente.' : 'Pedido anulado correctamente.'} onCerrar={onCerrar}>
          <p className={PUNTO_ANULAR}>Ya no aparece en Por recibir. Si el proveedor trae algo después, recíbalo sin pedido.</p>
        </ListoAnular>
      </Hoja>
    );
  }
  return (
    <Hoja titulo={llegoAlgo ? 'Cerrar lo que falta' : 'Anular este pedido'} subtitulo={subtitulo} onCerrar={onCerrar} onEnviar={enviar}>
      <p className={PUNTO_ANULAR}>
        {queSePierde(pedido, llegoAlgo)}
      </p>
      <MotivosRapidos motivo={motivo} onMotivo={setMotivo} />
      <MotivoAnular motivo={motivo} onMotivo={setMotivo} intento={intento} error={error} anulando={cerrando}
        placeholder="O ingrese otro motivo" textoBoton={llegoAlgo ? 'Cerrar lo que falta' : 'Anular pedido'} />
    </Hoja>
  );
}
