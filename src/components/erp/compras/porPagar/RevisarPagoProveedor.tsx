/**
 * RevisarPagoProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El último paso de «Pagar a …»: el monto grande, de dónde sale
 *            y qué facturas quedan pagadas o en abono; y, si pasa el
 *            límite, pedir el permiso al Dueño y esperar en la misma hoja.
 *
 * POR QUÉ EXISTE: HojaPagarProveedor.tsx no cabe en 200 líneas con todo.
 *            Solo pinta; pagar y pedir permiso lo hace usePagarProveedor.
 *
 * DEPENDE DE: components/ui (Button, Input), lib/pagoProveedor.ts,
 *             lib/pagos.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/porPagar/HojaPagarProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { CheckCircle2, Clock } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { formatCurrency } from '@/lib/formatCurrency';
import { repartoAMostrar } from '@/lib/pagoProveedor';
import { TEXTO_METODO } from '@/lib/pagos';
import type { DocumentoPorPagar, NuevoPagoProveedor } from '@/types/porPagar';

export function ResumenPago({ datos, docs, cuenta }: { datos: NuevoPagoProveedor; docs: DocumentoPorPagar[]; cuenta: string }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-card bg-light px-4 py-4 text-center ring-1 ring-line">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">Proveedor</p>
        <p className="tabular text-3xl font-semibold text-dark">{formatCurrency(datos.monto)}</p>
        <p className="mt-1 text-sm text-muted">
          {TEXTO_METODO[datos.metodo]} · {cuenta}{datos.referencia ? ` · Ref. ${datos.referencia}` : ''}
        </p>
      </div>
      <ul className="flex flex-col gap-1.5">
        {repartoAMostrar(datos, docs).map(({ doc, monto, completa }) => (
          <li key={doc?.id ?? monto} className="flex items-center justify-between gap-2 text-sm">
            <span className="min-w-0 truncate text-dark">{doc?.numero ?? 'Sin número'}</span>
            <span className="flex flex-none items-center gap-2">
              <span className={completa ? 'text-xs font-medium text-mint-ink dark:text-mint-dark' : 'text-xs text-muted'}>
                {completa ? 'Queda pagada' : 'Abono'}
              </span>
              <span className="font-semibold text-dark"><CifraTabla monto={monto} /></span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PedirPermisoPago({ enviando, onPedir }: { enviando: boolean; onPedir: (motivo: string) => void }) {
  const [motivo, setMotivo] = useState('');
  return (
    <div className="flex flex-col gap-3 rounded-tile bg-gold-soft px-4 py-3.5 text-gold-ink ring-1 ring-gold-dark/20">
      <p className="text-sm font-semibold">Este pago pasa de su límite: hace falta el permiso del Dueño.</p>
      <Input label="Motivo (opcional)" value={motivo} onChange={(e) => setMotivo(e.target.value)} autoComplete="off" />
      <Button onClick={() => onPedir(motivo)} disabled={enviando}>{enviando ? 'Pidiendo…' : 'Pedir permiso al Dueño'}</Button>
    </div>
  );
}

export function EsperandoPermiso() {
  return (
    <div className="flex items-start gap-2.5 rounded-tile bg-gold-soft px-4 py-3.5 text-sm text-gold-ink ring-1 ring-gold-dark/20">
      <Clock size={16} className="mt-0.5 flex-none" aria-hidden />
      <div>
        <p className="font-semibold">Se solicitó autorización al Dueño.</p>
        <p>Cuando lo apruebe en Pendientes, presione «Ya aprobó: pagar». No modifique el pago mientras tanto.</p>
      </div>
    </div>
  );
}

// Cerrar mientras se espera el permiso: la solicitud queda en Pendientes, pero
// este pago no se puede retomar; al volver a pagar se pide otro permiso.
export function AvisoCerrarEsperando({ onSeguir, onCerrar }: { onSeguir: () => void; onCerrar: () => void }) {
  return (
    <div role="alertdialog" aria-label="¿Cerrar sin pagar?"
      className="flex flex-col gap-3 rounded-tile bg-gold-soft px-4 py-3.5 text-sm text-gold-ink ring-1 ring-gold-dark/20">
      <p><span className="font-semibold">¿Cerrar sin pagar?</span> Si cierra, este permiso ya no sirve:
        cuando vuelva a pagar deberá solicitar de nuevo la autorización del Dueño.</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onCerrar}>Cerrar igual</Button>
        <Button autoFocus onClick={onSeguir}>Seguir esperando</Button>
      </div>
    </div>
  );
}

export function PagoListo({ monto, nombre, onCerrar }: { monto: number; nombre: string; onCerrar: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-4 text-center">
      <CheckCircle2 size={36} className="text-mint-dark" aria-hidden />
      <p className="text-lg font-semibold text-dark">Pago guardado</p>
      <p className="text-sm text-muted">Pagó {formatCurrency(monto)} a {nombre}.</p>
      <Button onClick={onCerrar} autoFocus>Listo</Button>
    </div>
  );
}
