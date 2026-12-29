/**
 * HojaAnular.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana para anular una compra: dice qué pasa con el pago,
 *            pregunta qué pasa con la mercadería (se queda para
 *            registrarla bien, o no llegó y sale del inventario), pide el
 *            motivo y muestra el resultado en la misma ventana.
 *
 * POR QUÉ EXISTE: Nadie borra nada. Una compra mal registrada se anula y
 *            se registra de nuevo; una entrega que no debió existir se
 *            anula con su compra para que no vuelva a pedir papel. Solo
 *            pinta: el envío lo hace hooks/useFacturas.ts.
 *
 * DEPENDE DE: components/ui/Hoja.tsx, ./MotivoAnular.tsx, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/ListaFacturas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Hoja } from '@/components/ui/Hoja';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_NUEVA_FACTURA } from '@/lib/routes';
import type { Factura } from '@/types/facturas';
import { BOTON_ANULAR, ListoAnular, MotivoAnular, motivoCorto, PUNTO_ANULAR } from './MotivoAnular';

interface HojaAnularProps {
  factura: Factura;
  anulando: boolean;
  error: string | null;
  // Devuelve cuánto dinero volvió a las cuentas, o null si no se pudo.
  onAnular: (motivo: string, quedaMercaderia: boolean) => Promise<number | null>;
  onCerrar: () => void;
}

const OPCIONES = [
  { queda: true, titulo: 'Permanece en bodega', texto: 'La compra se registró mal. La entrega vuelve a «Documentos pendientes» para registrarla bien.' },
  { queda: false, titulo: 'No se recibió o se registró por error', texto: 'La mercadería se retira del inventario y la entrega se anula. No disponible si ya se vendió una parte.' },
];

function Mercaderia({ queda, onCambiar }: { queda: boolean; onCambiar: (q: boolean) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-semibold">Destino de la mercadería</legend>
      {OPCIONES.map((o) => (
        <label key={o.titulo} className={cn('flex cursor-pointer gap-3 rounded-tile p-3 ring-1',
          queda === o.queda ? 'bg-primary-soft ring-2 ring-primary' : 'bg-surface ring-line hover:bg-light')}>
          <input type="radio" name="mercaderia" checked={queda === o.queda} onChange={() => onCambiar(o.queda)} className="mt-1 accent-primary" />
          <span>
            <span className="block font-semibold">{o.titulo}</span>
            <span className="block text-sm font-normal text-muted">{o.texto}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

// enCamino: compra en ruta que no ha traído nada; no hay mercadería que decidir.
function Resultado({ devuelto, queda, enCamino, onCerrar }: { devuelto: number; queda: boolean; enCamino: boolean; onCerrar: () => void }) {
  const destino = queda ? 'La entrega quedó en «Documentos pendientes» para registrarla bien.' : 'La mercadería se retiró del inventario y la entrega se anuló.';
  return (
    <ListoAnular titulo="Compra anulada correctamente." onCerrar={onCerrar}>
      {devuelto > 0 && <p className={PUNTO_ANULAR}>{formatCurrency(devuelto)} volvieron a la cuenta de donde salieron.</p>}
      <p className={PUNTO_ANULAR}>
        {enCamino ? 'Se retiró de Por recibir.' : destino}
      </p>
      {queda && !enCamino && <Link href={RUTA_NUEVA_FACTURA} className={`${BOTON_ANULAR} bg-fuerte text-fuerte-ink hover:bg-fuerte-soft`}>Registrar la compra correcta</Link>}
    </ListoAnular>
  );
}

export function HojaAnular({ factura, anulando, error, onAnular, onCerrar }: HojaAnularProps) {
  const [motivo, setMotivo] = useState('');
  const [queda, setQueda] = useState(true);
  const [intento, setIntento] = useState(false);
  const [devuelto, setDevuelto] = useState<number | null>(null);
  const enCamino = factura.porRecibir === 'todo';
  const enviar = () => {
    setIntento(true);
    if (motivoCorto(motivo) || anulando || devuelto !== null) return;
    void onAnular(motivo.trim(), queda).then(setDevuelto);
  };
  const subtitulo = `${factura.numero || 'Sin número'} · ${factura.proveedor} · ${formatCurrency(factura.total)}`;
  if (devuelto !== null) {
    return <Hoja titulo="Compra anulada" subtitulo={subtitulo} onCerrar={onCerrar}><Resultado devuelto={devuelto} queda={queda} enCamino={enCamino} onCerrar={onCerrar} /></Hoja>;
  }
  return (
    <Hoja titulo="Anular esta compra" subtitulo={subtitulo} onCerrar={onCerrar} onEnviar={enviar}>
      <p className={PUNTO_ANULAR}>Se retira del libro de compras y del saldo del proveedor. Se conserva en «Anuladas» con su motivo.</p>
      {factura.pagado > 0 && (
        <p className="rounded-tile bg-gold-soft p-3 text-sm font-medium text-gold-ink ring-1 ring-gold">
          Ya pagó {formatCurrency(factura.pagado)}: ese pago también se anula y el monto se reintegra a su cuenta de origen.
        </p>
      )}
      {!enCamino && <Mercaderia queda={queda} onCambiar={setQueda} />}
      <MotivoAnular motivo={motivo} onMotivo={setMotivo} intento={intento} error={error} anulando={anulando}
        placeholder={queda ? 'Se registró con otro total' : 'La mercadería no fue entregada'} textoBoton="Anular compra" />
    </Hoja>
  );
}
