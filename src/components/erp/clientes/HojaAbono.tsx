/**
 * HojaAbono.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Registrar un abono de un cliente: cuánto, cómo pagó, a qué
 *            cuenta entró mediante tarjetas visuales táctiles, estado
 *            «Procesando abono…» y comprobante «¡Abono registrado!».
 *
 * POR QUÉ EXISTE: El abono paga primero la venta más vieja (lo decide la
 *            base). Evita selects nativos grandes en móvil y errores
 *            pegados al cambiar de forma de pago.
 *
 * DEPENDE DE: components/ui (Hoja, CampoMonto, Input, Button), Segmentado,
 *             ConfirmacionAbono, lib/fiado.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/clientes/PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Building2, Check, CreditCard, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CampoMonto } from '@/components/ui/CampoMonto';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { FORMAS_PAGO, type FormaAbono } from '@/lib/fiado';
import { escribirMonto, formatCurrency, leerMonto } from '@/lib/formatCurrency';
import type { FormaPago } from '@/types/clientes';
import type { CuentaDinero } from '@/types/facturas';
import { Segmentado } from '../Segmentado';
import { ConfirmacionAbono, EstadoProcesandoAbono } from './ConfirmacionAbono';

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

type FaseAbono = 'formulario' | 'procesando' | 'listo';

const sinCerrar = () => undefined;

const tipoCuenta = (tipo: CuentaDinero['tipo']) => {
  if (tipo === 'banco') return 'Banco';
  if (tipo === 'efectivo') return 'Efectivo';
  if (tipo === 'tarjeta') return 'Tarjeta';
  return 'Billetera';
};

function SelectorCuentasVisual({ cuentas, cuentaId, errorCuentas, onElegir }: {
  cuentas: CuentaDinero[]; cuentaId: string; errorCuentas: string | null; onElegir: (id: string) => void;
}) {
  if (errorCuentas) return <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink">{errorCuentas}</p>;
  if (cuentas.length === 0) return <p className="rounded-tile bg-light px-3 py-2.5 text-xs text-muted ring-1 ring-line">Todavía no hay cuentas de dinero en la empresa.</p>;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted">¿A qué cuenta entró?</span>
      <div role="radiogroup" aria-label="¿A qué cuenta entró?" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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

function CamposNoEfectivo({ f, cuentas, errorCuentas, onCambiar }: {
  f: FormaAbono; cuentas: CuentaDinero[]; errorCuentas: string | null; onCambiar: (x: Partial<FormaAbono>) => void;
}) {
  const pideBoleta = f.forma === 'transferencia' || f.forma === 'deposito';
  return (
    <>
      <SelectorCuentasVisual cuentas={cuentas} cuentaId={f.cuentaId} errorCuentas={errorCuentas} onElegir={(cuentaId) => onCambiar({ cuentaId })} />
      <Input label={pideBoleta ? 'Número de boleta o transferencia' : 'Referencia (opcional)'} value={f.referencia}
        onChange={(e) => onCambiar({ referencia: e.target.value })} autoComplete="off" inputMode={pideBoleta ? 'numeric' : undefined} />
    </>
  );
}

function FormularioAbono({ nombre, debe, f, cuentas, errorCuentas, error, enviando, onCambiar, onEnviar, onCerrar }: {
  nombre: string; debe: number; f: FormaAbono; cuentas: CuentaDinero[];
  errorCuentas: string | null; error: string | null; enviando: boolean;
  onCambiar: (x: Partial<FormaAbono>) => void; onEnviar: () => void; onCerrar: () => void;
}) {
  return (
    <Hoja titulo={`Abono de ${nombre}`} subtitulo={`Debe ${formatCurrency(debe)}. Paga primero la venta más vieja.`}
      onCerrar={onCerrar} onEnviar={onEnviar}>
      <CampoMonto etiqueta="¿Cuánto abona?" valor={f.monto} autoFocus onCambiar={(t) => onCambiar({ monto: escribirMonto(t, f.monto) })} />
      <button type="button" onClick={() => onCambiar({ monto: escribirMonto(debe.toFixed(2)) })}
        className="-mt-2 flex min-h-11 items-center self-start text-sm font-medium text-primary underline-offset-2 hover:underline md:min-h-0">
        Paga todo ({formatCurrency(debe)})
      </button>
      <Segmentado<FormaPago> etiqueta="¿Cómo pagó?" opciones={FORMAS_PAGO} valor={f.forma} onCambiar={(forma) => onCambiar({ forma })} />
      {f.forma === 'efectivo' ? <p className="text-sm text-muted">Entra a tu caja abierta y se cuenta en tu arqueo.</p>
        : <CamposNoEfectivo f={f} cuentas={cuentas} errorCuentas={errorCuentas} onCambiar={onCambiar} />}
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCerrar}>Cancelar</Button>
        <Button type="submit" variant="mint" disabled={enviando}>Registrar abono</Button>
      </div>
    </Hoja>
  );
}

export function HojaAbono({ nombre, debe, cuentas, errorCuentas, enviando, onAbonar, onCerrar }: HojaAbonoProps) {
  const [f, setF] = useState<FormaAbono>({ monto: '', forma: 'efectivo', cuentaId: '', referencia: '' });
  const [error, setError] = useState<string | null>(null);
  const [fase, setFase] = useState<FaseAbono>('formulario');
  // La deuda de antes de abonar: al guardar, la cuenta se recarga y `debe` ya trae el abono restado.
  const [debeAntes, setDebeAntes] = useState(debe);
  const cambiar = (x: Partial<FormaAbono>) => { setError(null); setF((v) => ({ ...v, ...x })); };
  const montoNum = leerMonto(f.monto) ?? 0;
  const cuentaNombre = cuentas.find((c) => c.id === f.cuentaId)?.nombre ?? null;

  const enviar = async () => {
    if (enviando || fase !== 'formulario') return;
    setError(null);
    setDebeAntes(debe);
    setFase('procesando');
    const e = await onAbonar(f);
    if (e) { setFase('formulario'); setError(e); } else setFase('listo');
  };

  if (fase === 'procesando') {
    return <Hoja titulo={`Abono de ${nombre}`} onCerrar={sinCerrar}><EstadoProcesandoAbono nombre={nombre} monto={montoNum} /></Hoja>;
  }
  if (fase === 'listo') {
    return (
      <Hoja titulo="Comprobante de abono" onCerrar={onCerrar}>
        <ConfirmacionAbono nombre={nombre} monto={montoNum} debe={debeAntes} forma={f.forma}
          cuenta={f.forma === 'efectivo' ? null : cuentaNombre} referencia={f.referencia} onCerrar={onCerrar} />
      </Hoja>
    );
  }
  return <FormularioAbono nombre={nombre} debe={debe} f={f} cuentas={cuentas} errorCuentas={errorCuentas}
    error={error} enviando={enviando} onCambiar={cambiar} onEnviar={() => void enviar()} onCerrar={onCerrar} />;
}
