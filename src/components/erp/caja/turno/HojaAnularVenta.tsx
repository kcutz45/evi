/**
 * HojaAnularVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana emergente para anular una venta del turno abierto
 *            en /caja con motivo obligatorio (void_sale) y pantalla de
 *            confirmación dentro del mismo modal.
 *
 * POR QUÉ EXISTE: Fase 4 Parte F (docs/ERP_VENTAS.md §6). Revierte el
 *            inventario y los pagos del turno abierto sin perder el
 *            motivo escrito si el servidor rechaza la operación.
 *
 * DEPENDE DE: Hoja, Button, Input, lib/ticketImpresion.ts,
 *             lib/formasPago.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/caja/turno/ModalesCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { MOTIVO_MAXIMO } from '@/lib/constants';
import { horaGT } from '@/lib/dates';
import { tieneMouse } from '@/lib/dispositivo';
import { nombreFormaPago } from '@/lib/formasPago';
import { formatCurrency } from '@/lib/formatCurrency';
import { validarMotivoAnulacionVenta } from '@/lib/ticketImpresion';
import type { VentaTurno } from '@/lib/ventaSchemas';

interface HojaAnularVentaProps {
  venta: VentaTurno;
  anulando: boolean;
  errorServidor: string | null;
  onAnular: (ventaId: string, motivo: string) => Promise<boolean>;
  onCerrar: () => void;
}

function ResumenVentaAnular({ venta }: { venta: VentaTurno }) {
  return (
    <dl className="divide-y divide-line rounded-tile bg-light px-3.5 py-1 text-left text-sm ring-1 ring-line">
      <div className="flex items-baseline justify-between gap-3 py-2">
        <dt className="text-xs font-medium text-muted">Comprobante</dt>
        <dd className="font-mono text-xs font-semibold text-dark">
          {venta.numero ?? 'Sin número'}{venta.hora ? ` · ${horaGT(venta.hora)}` : ''}
        </dd>
      </div>
      <div className="flex items-baseline justify-between gap-3 py-2">
        <dt className="text-xs font-medium text-muted">Cliente</dt>
        <dd className="truncate text-right text-xs font-medium text-dark">{venta.cliente}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-3 py-2">
        <dt className="text-xs font-medium text-muted">Total · {venta.formas.map(nombreFormaPago).join(', ')}</dt>
        <dd className="tabular font-mono text-sm font-semibold text-dark">{formatCurrency(venta.total)}</dd>
      </div>
    </dl>
  );
}

function AnulacionLista({ venta, motivo, onCerrar }: { venta: VentaTurno; motivo: string; onCerrar: () => void }) {
  return (
    <div className="flex flex-col gap-4 text-left">
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-mint-dark">
        <CheckCircle2 size={18} strokeWidth={2} aria-hidden /> Anulación registrada
      </span>
      <dl className="divide-y divide-line rounded-tile bg-light px-3.5 py-1 text-sm ring-1 ring-line">
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="text-xs font-medium text-muted">Venta anulada</dt>
          <dd className="font-mono text-sm font-semibold text-dark">{venta.numero ?? 'Sin número'}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-2">
          <dt className="text-xs font-medium text-muted">Monto revertido</dt>
          <dd className="tabular font-mono text-sm font-semibold text-dark">{formatCurrency(venta.total)}</dd>
        </div>
        <div className="py-2">
          <dt className="text-xs font-medium text-muted">Motivo registrado</dt>
          <dd className="mt-0.5 text-xs font-normal text-dark">{motivo}</dd>
        </div>
      </dl>
      <p className="text-xs text-muted">La mercadería fue reintegrada al inventario y los pagos quedaron anulados.</p>
      <Button variant="primary" size="lg" fullWidth onClick={onCerrar} autoFocus>Listo</Button>
    </div>
  );
}

export function HojaAnularVenta({ venta, anulando, errorServidor, onAnular, onCerrar }: HojaAnularVentaProps) {
  const [motivo, setMotivo] = useState('');
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const [anulada, setAnulada] = useState<string | null>(null);

  const enviar = async () => {
    if (anulando) return;
    const val = validarMotivoAnulacionVenta(motivo);
    if (!val.ok) { setErrorLocal(val.error); return; }
    setErrorLocal(null);
    if (await onAnular(venta.id, val.motivo)) setAnulada(val.motivo);
  };

  if (anulada) {
    return (
      <Hoja titulo="Venta anulada" onCerrar={onCerrar}>
        <AnulacionLista venta={venta} motivo={anulada} onCerrar={onCerrar} />
      </Hoja>
    );
  }

  return (
    <Hoja titulo="Anular venta" subtitulo="Solo aplica para ventas del turno abierto; en turnos cerrados corresponde una devolución."
      onCerrar={onCerrar} onEnviar={() => void enviar()}>
      <ResumenVentaAnular venta={venta} />
      <Input label="Motivo de anulación (obligatorio)" placeholder="Ej. Error en cantidad facturada o cambio de producto"
        maxLength={MOTIVO_MAXIMO} value={motivo} autoFocus={tieneMouse()}
        onChange={(e) => { setErrorLocal(null); setMotivo(e.target.value); }} />
      {(errorLocal ?? errorServidor) && (
        <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/20">
          {errorLocal ?? errorServidor}
        </p>
      )}
      <div className="flex items-center justify-end gap-2 border-t border-line pt-3">
        <Button variant="ghost" onClick={onCerrar} disabled={anulando}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={anulando}>
          {anulando ? 'Anulando…' : 'Confirmar anulación'}
        </Button>
      </div>
    </Hoja>
  );
}
