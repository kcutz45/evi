/**
 * HojaAbono.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Registrar un abono de un cliente: cuánto, cómo pagó y, si no
 *            es efectivo, a qué cuenta entró (y el número de boleta).
 *
 * POR QUÉ EXISTE: El abono paga primero la venta más vieja (lo decide la
 *            base). En efectivo entra a la caja abierta de quien cobra y
 *            cuadra en su arqueo (decidido con el dueño, 7-dic-2026).
 *
 * DEPENDE DE: components/ui (Hoja, CampoMonto, CampoSelect, Input, Button),
 *             Segmentado, lib/fiado.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/clientes/PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CampoMonto } from '@/components/ui/CampoMonto';
import { CampoSelect } from '@/components/ui/CampoSelect';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { FORMAS_PAGO, type FormaAbono } from '@/lib/fiado';
import { escribirMonto, formatCurrency } from '@/lib/formatCurrency';
import type { FormaPago } from '@/types/clientes';
import type { CuentaDinero } from '@/types/facturas';
import { Segmentado } from '../Segmentado';

interface HojaAbonoProps {
  nombre: string;
  debe: number;
  cuentas: CuentaDinero[];
  // Si no se pudieron cargar las cuentas, se dice eso (no «no hay cuentas»).
  errorCuentas: string | null;
  enviando: boolean;
  onAbonar: (f: FormaAbono) => Promise<string | null>;
  onCerrar: () => void;
}

interface CamposProps {
  f: FormaAbono;
  cuentas: CuentaDinero[];
  errorCuentas: string | null;
  onCambiar: (x: Partial<FormaAbono>) => void;
}

function CamposNoEfectivo({ f, cuentas, errorCuentas, onCambiar }: CamposProps) {
  const opciones = [{ valor: '', texto: 'Elegí la cuenta' }, ...cuentas.map((c) => ({ valor: c.id, texto: c.nombre }))];
  const pideBoleta = f.forma === 'transferencia' || f.forma === 'deposito';
  return (
    <>
      <CampoSelect label="¿A qué cuenta entró?" value={f.cuentaId} opciones={opciones} onChange={(v) => onCambiar({ cuentaId: v })}
        error={errorCuentas ?? undefined} hint={cuentas.length === 0 ? 'Todavía no hay cuentas de dinero en la empresa.' : undefined} />
      <Input label={pideBoleta ? 'Número de boleta o transferencia' : 'Referencia (opcional)'} value={f.referencia}
        onChange={(e) => onCambiar({ referencia: e.target.value })} autoComplete="off" inputMode={pideBoleta ? 'numeric' : undefined} />
    </>
  );
}

export function HojaAbono({ nombre, debe, cuentas, errorCuentas, enviando, onAbonar, onCerrar }: HojaAbonoProps) {
  const [f, setF] = useState<FormaAbono>({ monto: '', forma: 'efectivo', cuentaId: '', referencia: '' });
  const [error, setError] = useState<string | null>(null);
  const cambiar = (x: Partial<FormaAbono>) => setF((v) => ({ ...v, ...x }));
  const enviar = async () => {
    if (enviando) return;
    setError(null);
    const e = await onAbonar(f);
    if (e) setError(e); else onCerrar();
  };
  return (
    <Hoja titulo={`Abono de ${nombre}`} subtitulo={`Debe ${formatCurrency(debe)}. El abono paga primero la venta más vieja.`}
      onCerrar={onCerrar} onEnviar={() => void enviar()}>
      <CampoMonto etiqueta="¿Cuánto abona?" valor={f.monto} autoFocus onCambiar={(t) => cambiar({ monto: escribirMonto(t, f.monto) })} />
      <button type="button" onClick={() => cambiar({ monto: escribirMonto(debe.toFixed(2)) })}
        className="-mt-2 flex min-h-11 items-center self-start text-sm font-medium md:min-h-0 text-primary underline-offset-2 hover:underline">
        Paga todo ({formatCurrency(debe)})
      </button>
      <Segmentado<FormaPago> etiqueta="¿Cómo pagó?" opciones={FORMAS_PAGO} valor={f.forma} onCambiar={(forma) => cambiar({ forma })} />
      {f.forma === 'efectivo' ? <p className="text-sm text-muted">Entra a tu caja abierta y se cuenta en tu arqueo.</p>
        : <CamposNoEfectivo f={f} cuentas={cuentas} errorCuentas={errorCuentas} onCambiar={cambiar} />}
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCerrar}>Cancelar</Button>
        <Button type="submit" variant="mint" disabled={enviando}>{enviando ? 'Guardando…' : 'Registrar abono'}</Button>
      </div>
    </Hoja>
  );
}
