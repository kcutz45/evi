/**
 * PasosPagoProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los tres primeros pasos de «Pagar a …»: cuánto le pagás (con
 *            atajos «Todo lo vencido» y «Todo»), de dónde sale y qué
 *            facturas cubre (repartido solo, o escrito a mano).
 *
 * POR QUÉ EXISTE: HojaPagarProveedor.tsx no cabe en 200 líneas con todo;
 *            aquí solo se pinta y se avisa lo que cambia.
 *
 * DEPENDE DE: components/ui (CampoMonto, Input, Button), CamposPago.tsx,
 *             lib/porPagar.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/porPagar/HojaPagarProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Info } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CampoMonto } from '@/components/ui/CampoMonto';
import { Input } from '@/components/ui/Input';
import { escribirMonto, formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { estaVencido, repartirPago } from '@/lib/porPagar';
import { textoVence } from '@/lib/porPagarTextos';
import type { CuentaDinero, DatosPago } from '@/types/facturas';
import type { DocumentoPorPagar } from '@/types/porPagar';
import { CamposPago } from '../CamposPago';

const nombreDoc = (d: DocumentoPorPagar) => (d.numero ? `${d.serie ? `${d.serie}-` : ''}${d.numero}` : 'Sin número');

export function PasoMonto({ monto, debe, vencido, onMonto }: {
  monto: string; debe: number; vencido: number; onMonto: (m: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <CampoMonto etiqueta="¿Cuánto le pagás?" valor={monto} autoFocus onCambiar={(t) => onMonto(escribirMonto(t, monto))} />
      <div className="flex flex-wrap gap-2">
        {vencido > 0 && vencido < debe && (
          <Button variant="soft" onClick={() => onMonto(escribirMonto(vencido.toFixed(2)))}>Todo lo vencido ({formatCurrency(vencido)})</Button>
        )}
        <Button variant="soft" onClick={() => onMonto(escribirMonto(debe.toFixed(2)))}>Todo ({formatCurrency(debe)})</Button>
      </div>
    </div>
  );
}

export function PasoCuenta({ cuentas, pago, onCambiar }: {
  cuentas: CuentaDinero[]; pago: DatosPago; onCambiar: (c: Partial<DatosPago>) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <CamposPago cuentas={cuentas} pago={pago} onCambiar={onCambiar} />
      {pago.metodo === 'efectivo' && (
        <p className="flex items-start gap-2 rounded-tile bg-light px-3.5 py-2.5 text-xs text-muted ring-1 ring-line">
          <Info size={14} className="mt-0.5 flex-none" aria-hidden />
          Si sale del cajón con tu turno abierto, se resta del efectivo al cuadrar la caja.
        </p>
      )}
    </div>
  );
}

function FilaReparto({ d, hoy, valor, editable, onCambiar }: {
  d: DocumentoPorPagar; hoy: string; valor: string; editable: boolean; onCambiar: (t: string) => void;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-light px-3.5 py-2.5 ring-1 ring-line">
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-dark">{nombreDoc(d)}</span>
        <span className={estaVencido(d.vence, hoy) ? 'text-xs text-gold-ink' : 'text-xs text-muted'}>
          {textoVence(d.vence, hoy).texto} · le faltan {formatCurrency(d.pendiente)}
        </span>
      </span>
      {editable ? (
        <Input label={`Monto a ${nombreDoc(d)}`} inputMode="decimal" value={valor} className="w-32"
          onChange={(e) => onCambiar(escribirMonto(e.target.value, valor))} />
      ) : (
        <span className="tabular text-sm font-semibold text-dark">{valor ? formatCurrency(leerMonto(valor) ?? 0) : '—'}</span>
      )}
    </li>
  );
}

export function PasoFacturas({ docs, hoy, monto, reparto, onReparto }: {
  docs: DocumentoPorPagar[]; hoy: string; monto: number;
  reparto: Record<string, string> | null; onReparto: (r: Record<string, string> | null) => void;
}) {
  const auto = Object.fromEntries(repartirPago(docs, monto).map((l) => [l.documentoId, l.monto.toFixed(2)]));
  const valores = reparto ?? auto;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        {reparto ? 'Escribí cuánto va a cada factura.' : 'Va primero a la factura que vence antes.'}
      </p>
      <ul className="flex flex-col gap-2">
        {docs.map((d) => (
          <FilaReparto key={d.id} d={d} hoy={hoy} valor={valores[d.id] ?? ''} editable={reparto !== null}
            onCambiar={(t) => onReparto({ ...valores, [d.id]: t })} />
        ))}
      </ul>
      <Button variant="ghost" onClick={() => onReparto(reparto ? null : auto)} className="self-start">
        {reparto ? 'Repartir solo otra vez' : 'Cambiar el reparto'}
      </Button>
    </div>
  );
}
