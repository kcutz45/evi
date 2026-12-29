/**
 * HojaFiado.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cobrar la venta al fiado: el cliente puede dar algo ahora
 *            en efectivo y el resto queda en su cuenta. Si pasa su
 *            límite, se pide permiso al Dueño y, cuando lo aprueba en
 *            Pendientes, se guarda la venta desde aquí.
 *
 * POR QUÉ EXISTE: Fase 5, decidido con el dueño (7-dic-2026): se fía solo
 *            a clientes con nombre y límite; pasarse lo autoriza el Dueño.
 *            La base revisa todo (38_fiado_clientes.sql, confirm_sale).
 *
 * DEPENDE DE: components/ui (Hoja, CampoMonto, Button, MontoGrande),
 *             CobroListo, lib/formatCurrency.ts, lib/ticketImpresion.ts
 * USADO EN:   components/erp/vender/CobroVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CampoMonto } from '@/components/ui/CampoMonto';
import { Hoja } from '@/components/ui/Hoja';
import { MontoGrande } from '@/components/ui/MontoGrande';
import { quedaDebiendo } from '@/lib/fiadoVenta';
import { escribirMonto, formatCurrency, leerMonto } from '@/lib/formatCurrency';
import type { ResumenPedido } from '@/lib/resumenVenta';
import { armarTicketDesdeCobro, type EmpresaTicket } from '@/lib/ticketImpresion';
import type { ClienteVenta, ResultadoFiado, VentaHecha } from '@/types/ventas';
import { CobroListo } from './CobroListo';

interface HojaFiadoProps {
  total: number;
  cliente: ClienteVenta;
  empresa: EmpresaTicket;
  resumen: ResumenPedido;
  cobrando: boolean;
  error: string | null;
  onFiar: (inicial: number) => Promise<ResultadoFiado | null>;
  // Si tras un error la autorización pedida sigue vigente (useCobroVenta).
  sigueEnEspera: () => boolean;
  onTerminar: () => void;
  seguir?: string;
  onVolver: () => void;
}

// Mientras se guarda no se puede cerrar (igual que en HojaCobro).
const sinCerrar = () => undefined;

function Espera() {
  return (
    <div role="status" className="rounded-tile bg-gold-soft px-3.5 py-3 text-sm text-gold-ink ring-1 ring-gold-dark/20">
      <p className="font-semibold">Supera el límite de crédito: se solicitará autorización al Dueño.</p>
      <p>Cuando lo apruebe en Pendientes, presione «Ya aprobó». No modifique el ticket mientras tanto.</p>
    </div>
  );
}

export function HojaFiado(p: HojaFiadoProps) {
  const [texto, setTexto] = useState('');
  const [espera, setEspera] = useState(false);
  const [hecha, setHecha] = useState<VentaHecha | null>(null);
  const inicial = texto.trim() ? leerMonto(texto) : 0;
  const valido = inicial !== null && inicial < p.total;
  const debe = valido ? quedaDebiendo(p.total, inicial) : p.total;
  const fiar = async () => {
    if (!valido || p.cobrando || hecha) return;
    const r = await p.onFiar(inicial);
    if (r?.tipo === 'hecha') setHecha(r.venta);
    else setEspera(r?.tipo === 'espera' || p.sigueEnEspera());
  };
  if (hecha) {
    const ticket = armarTicketDesdeCobro({ empresa: p.empresa, numero: hecha.numero ?? 'Guardada', total: hecha.total,
      pagos: hecha.pagos, vuelto: 0, fiado: debe, anticipo: hecha.anticipo, cliente: p.cliente, resumen: p.resumen });
    return <Hoja centrada titulo="Venta a crédito lista" onCerrar={p.onTerminar}><CobroListo venta={hecha} vuelto={0} cliente={p.cliente} ticket={ticket} fiado={debe} onTerminar={p.onTerminar} seguir={p.seguir} /></Hoja>;
  }
  return (
    <Hoja titulo={`Dar crédito a ${p.cliente.nombre}`} subtitulo="El resto se registra en la cuenta del cliente."
      onCerrar={p.cobrando ? sinCerrar : p.onVolver} onEnviar={() => void fiar()}>
      <div className="flex items-baseline justify-between gap-3 border-b border-line pb-3">
        <span className="text-sm font-medium text-muted">Saldo pendiente</span>
        <MontoGrande monto={debe} className="text-3xl text-dark" />
      </div>
      <CampoMonto etiqueta={`Da ahora en efectivo (opcional, de ${formatCurrency(p.total)})`} valor={texto} autoFocus
        onCambiar={(t) => { setTexto(escribirMonto(t, texto)); setEspera(false); }} />
      {!valido && <p role="alert" className="text-sm font-medium text-gold-ink">Si paga todo, cóbrelo normal (no es a crédito).</p>}
      {espera && <Espera />}
      {p.error && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink ring-1 ring-gold-dark/20">{p.error}</p>}
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex flex-col-reverse gap-2 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={p.onVolver} disabled={p.cobrando}>Volver al cobro</Button>
        <Button type="submit" variant="mint" size="lg" disabled={!valido || p.cobrando}>
          {p.cobrando ? 'Guardando…' : espera ? 'Ya aprobó: guardar venta' : `Dar ${formatCurrency(debe)} a crédito`}
        </Button>
      </div>
    </Hoja>
  );
}
