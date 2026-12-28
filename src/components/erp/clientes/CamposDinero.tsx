/**
 * CamposDinero.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cómo entra (o sale) un dinero: efectivo, transferencia, depósito
 *            o tarjeta; y si no es efectivo, la cuenta y el número.
 *
 * POR QUÉ EXISTE: El abono, el anticipo de un pedido, lo recaudado y la devolución
 *            preguntan lo mismo. Estaba dentro de HojaAbono.tsx.
 *
 * DEPENDE DE: components/ui (Input), Segmentado, lib/fiado.ts
 * USADO EN:   HojaAbono.tsx, vender/AnticipoPedido.tsx, pedidosCliente/HojaCancelarPedido.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Building2, Check, CreditCard, Wallet } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { FORMAS_PAGO, type FormaAbono } from '@/lib/fiado';
import type { FormaPago } from '@/types/clientes';
import type { CuentaDinero } from '@/types/facturas';
import { Segmentado } from '../Segmentado';

const tipoCuenta = (tipo: CuentaDinero['tipo']) => {
  if (tipo === 'banco') return 'Banco';
  if (tipo === 'efectivo') return 'Efectivo';
  if (tipo === 'tarjeta') return 'Tarjeta';
  return 'Billetera';
};

function SelectorCuentasVisual({ pregunta, cuentas, cuentaId, errorCuentas, onElegir }: {
  pregunta: string; cuentas: CuentaDinero[]; cuentaId: string; errorCuentas: string | null; onElegir: (id: string) => void;
}) {
  if (errorCuentas) return <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink">{errorCuentas}</p>;
  if (cuentas.length === 0) return <p className="rounded-tile bg-light px-3 py-2.5 text-xs text-muted ring-1 ring-line">Todavía no hay cajas ni bancos en la empresa.</p>;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted">{pregunta}</span>
      <div role="radiogroup" aria-label={pregunta} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {cuentas.map((c) => {
          const activa = c.id === cuentaId;
          const Icon = c.tipo === 'banco' ? Building2 : c.tipo === 'efectivo' ? Wallet : CreditCard;
          return (
            <button key={c.id} type="button" role="radio" aria-checked={activa} onClick={() => onElegir(c.id)}
              className={cn(
                'flex min-h-11 items-center gap-2.5 rounded-tile px-3 py-2 text-left ring-1 transition-colors',
                activa ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-light text-dark ring-line hover:bg-track',
              )}>
              <Icon size={16} className="shrink-0" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{c.nombre}</span>
                <span className={cn('block text-xs', activa ? 'opacity-75' : 'text-muted')}>{tipoCuenta(c.tipo)}</span>
              </span>
              {activa && <Check size={15} className="shrink-0" aria-hidden />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CamposNoEfectivo({ pregunta, f, cuentas, errorCuentas, onCambiar }: {
  pregunta: string; f: FormaAbono; cuentas: CuentaDinero[]; errorCuentas: string | null; onCambiar: (x: Partial<FormaAbono>) => void;
}) {
  const pideBoleta = f.forma === 'transferencia' || f.forma === 'deposito';
  return (
    <>
      <SelectorCuentasVisual pregunta={pregunta} cuentas={cuentas} cuentaId={f.cuentaId} errorCuentas={errorCuentas} onElegir={(cuentaId) => onCambiar({ cuentaId })} />
      <Input label={pideBoleta ? 'Número de boleta o transferencia' : 'Referencia (opcional)'} value={f.referencia}
        onChange={(e) => onCambiar({ referencia: e.target.value })} autoComplete="off" inputMode={pideBoleta ? 'numeric' : undefined} />
    </>
  );
}

interface CamposDineroProps {
  f: FormaAbono;
  cuentas: CuentaDinero[];
  errorCuentas: string | null;
  onCambiar: (x: Partial<FormaAbono>) => void;
  // true: el dinero sale (devolver un anticipo).
  sale?: boolean;
}

export function CamposDinero({ f, cuentas, errorCuentas, onCambiar, sale = false }: CamposDineroProps) {
  return (
    <>
      <Segmentado<FormaPago> etiqueta={sale ? '¿Cómo se devuelve?' : '¿Cómo pagó?'} opciones={FORMAS_PAGO} valor={f.forma} onCambiar={(forma) => onCambiar({ forma })} />
      {f.forma === 'efectivo' ? <p className="text-sm text-muted">{sale ? 'Sale de su caja abierta.' : 'Entra a su caja abierta y se cuenta en su arqueo.'}</p>
        : <CamposNoEfectivo f={f} cuentas={cuentas} errorCuentas={errorCuentas} onCambiar={onCambiar} pregunta={sale ? '¿De qué cuenta sale?' : '¿A qué cuenta entró?'} />}
    </>
  );
}
