/**
 * HojaAnularPago.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja «Anular pago» para que solo el Dueño anule un pago a
 *            proveedor de un turno abierto, pidiendo motivo obligatorio
 *            y confirmando el impacto antes de enviar.
 *
 * POR QUÉ EXISTE: Punto 25 de docs/ANTIGRAVITY_TAREAS.md. Mantiene el
 *            motivo intacto si la base rechaza la anulación.
 *
 * DEPENDE DE: Hoja, Button, Input, MontoGrande, lib/constants.ts,
 *             lib/dispositivo.ts, lib/formatCurrency.ts,
 *             lib/porPagarTextos.ts
 * USADO EN:   components/erp/compras/porPagar/PantallaCuentaProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { MontoGrande } from '@/components/ui/MontoGrande';
import { MOTIVO_MAXIMO, MOTIVO_MINIMO_ANULAR_PAGO } from '@/lib/constants';
import { tieneMouse } from '@/lib/dispositivo';
import { formatCurrency } from '@/lib/formatCurrency';
import { fechaConAnio } from '@/lib/dates';
import { etiquetaDocumento, nombreFormaPagoProveedor } from '@/lib/porPagarTextos';
import type { PagoProveedorHecho } from '@/types/porPagar';

interface HojaAnularPagoProps {
  proveedor: string;
  pago: PagoProveedorHecho;
  anulando: boolean;
  onAnular: (pagoId: string, motivo: string) => Promise<string | null>;
  onCerrar: () => void;
}

function ResumenPagoAnular({ pago }: { pago: PagoProveedorHecho }) {
  const docs = pago.documentos.map((d) => `${etiquetaDocumento(d)} (${formatCurrency(d.monto)})`).join(', ');
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-tile bg-light px-4 py-3 ring-1 ring-line">
        <p className="text-xs font-medium text-muted">Monto del pago</p>
        <MontoGrande monto={pago.monto} className="mt-1 text-3xl text-dark" />
      </div>
      <dl className="divide-y divide-line rounded-tile bg-light px-3.5 py-1 text-left text-sm ring-1 ring-line">
        <div className="flex items-baseline justify-between gap-3 py-2">
          <dt className="text-xs font-medium text-muted">Fecha</dt>
          <dd className="text-xs font-semibold text-dark">{fechaConAnio(pago.fecha)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-2">
          <dt className="text-xs font-medium text-muted">Forma y cuenta</dt>
          <dd className="truncate text-right text-xs font-medium text-dark">
            {nombreFormaPagoProveedor(pago.forma)} · {pago.cuenta}
          </dd>
        </div>
        {docs && (
          <div className="py-2">
            <dt className="text-xs font-medium text-muted">Facturas aplicadas</dt>
            <dd className="mt-0.5 text-xs font-medium text-dark">{docs}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

export function HojaAnularPago({ proveedor, pago, anulando, onAnular, onCerrar }: HojaAnularPagoProps) {
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const listo = motivo.trim().length >= MOTIVO_MINIMO_ANULAR_PAGO;

  const enviar = async () => {
    if (!listo || anulando) return;
    setError(null);
    const err = await onAnular(pago.id, motivo);
    if (err) setError(err);
    else onCerrar();
  };

  return (
    <Hoja titulo="Anular pago" subtitulo={proveedor} onCerrar={anulando ? () => undefined : onCerrar} onEnviar={() => void enviar()}>
      <ResumenPagoAnular pago={pago} />
      <p className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-xs font-medium leading-relaxed text-gold-ink ring-1 ring-gold-dark/20">
        Esto devuelve {formatCurrency(pago.monto)} a lo que le debés a {proveedor}. No se puede deshacer.
      </p>
      <Input label="Motivo de la anulación" value={motivo} maxLength={MOTIVO_MAXIMO} autoFocus={tieneMouse()}
        placeholder="Ej. Se anotó en la cuenta equivocada"
        hint={`Mínimo ${MOTIVO_MINIMO_ANULAR_PAGO} letras (${motivo.trim().length}/${MOTIVO_MINIMO_ANULAR_PAGO}).`}
        onChange={(e) => { setMotivo(e.target.value); setError(null); }} />
      {error && (
        <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink ring-1 ring-gold-dark/20">
          {error}
        </p>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onCerrar} disabled={anulando}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={!listo || anulando}>
          {anulando ? 'Anulando…' : 'Confirmar anulación'}
        </Button>
      </div>
    </Hoja>
  );
}
