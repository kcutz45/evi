/**
 * HojaAnularEntrega.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana para anular una entrega que espera su papel pero
 *            no llegó o se anotó por error: explica qué pasa, pide el
 *            motivo y muestra el resultado en la misma ventana.
 *
 * POR QUÉ EXISTE: Sin esto, una entrega equivocada pide su factura para
 *            siempre en «Documentos pendientes». Solo pinta: el envío lo hace
 *            hooks/useFacturas.ts.
 *
 * DEPENDE DE: components/ui/Hoja.tsx, ./MotivoAnular.tsx, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/ListaFacturas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Hoja } from '@/components/ui/Hoja';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Recepcion } from '@/types/compras';
import { ListoAnular, MotivoAnular, motivoCorto, PUNTO_ANULAR } from './MotivoAnular';

interface HojaAnularEntregaProps {
  entrega: Recepcion;
  anulando: boolean;
  error: string | null;
  onAnular: (motivo: string) => Promise<boolean>;
  onCerrar: () => void;
}

export function HojaAnularEntrega({ entrega, anulando, error, onAnular, onCerrar }: HojaAnularEntregaProps) {
  const [motivo, setMotivo] = useState('');
  const [intento, setIntento] = useState(false);
  const [listo, setListo] = useState(false);
  const enviar = () => {
    setIntento(true);
    if (motivoCorto(motivo) || anulando || listo) return;
    void onAnular(motivo.trim()).then(setListo);
  };
  const subtitulo = `${entrega.numero} · ${entrega.proveedor} · ${formatCurrency(entrega.valor)}`;
  if (listo) {
    return (
      <Hoja titulo="Entrega anulada" subtitulo={subtitulo} onCerrar={onCerrar}>
        <ListoAnular titulo="Entrega anulada correctamente." onCerrar={onCerrar}>
          <p className={PUNTO_ANULAR}>La mercadería se retiró del inventario.</p>
        </ListoAnular>
      </Hoja>
    );
  }
  return (
    <Hoja titulo="Anular esta entrega" subtitulo={subtitulo} onCerrar={onCerrar} onEnviar={enviar}>
      <p className={PUNTO_ANULAR}>Para mercadería no recibida o registrada por error. Se retira del inventario.</p>
      <p className={PUNTO_ANULAR}>No disponible si ya se vendió: registre la compra con «Registrar».</p>
      <MotivoAnular motivo={motivo} onMotivo={setMotivo} intento={intento} error={error} anulando={anulando}
        placeholder="Registro duplicado" textoBoton="Anular entrega" />
    </Hoja>
  );
}
