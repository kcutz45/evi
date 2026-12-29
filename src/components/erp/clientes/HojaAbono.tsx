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
 * DEPENDE DE: components/ui (Hoja, CampoMonto, Button), CamposDinero,
 *             ConfirmacionAbono, lib/fiado.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/clientes/PantallaCuentaCliente.tsx,
 *             caja/turno/PanelPorRecaudar.tsx, pedidosCliente/AccionesPedido.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CampoMonto } from '@/components/ui/CampoMonto';
import { Hoja } from '@/components/ui/Hoja';
import type { FormaAbono } from '@/lib/fiado';
import { escribirMonto, formatCurrency, leerMonto } from '@/lib/formatCurrency';
import type { CuentaDinero } from '@/types/facturas';
import { CamposDinero } from './CamposDinero';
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
  // Otro cobro con la misma hoja (por recaudar, anticipo). Sin él, es el abono de un cliente.
  textos?: TextosAbono;
}

export interface TextosAbono { titulo: string; subtitulo?: string; etiqueta: string; boton: string }

type FaseAbono = 'formulario' | 'listo';

const sinCerrar = () => undefined;

const textosAbono = (nombre: string, debe: number): TextosAbono => ({
  titulo: `Abono de ${nombre}`, subtitulo: `Debe ${formatCurrency(debe)}. Paga primero la venta más vieja.`, etiqueta: 'Monto del abono', boton: 'Registrar abono',
});

function FormularioAbono({ textos, debe, f, cuentas, errorCuentas, error, enviando, onCambiar, onEnviar, onCerrar }: {
  textos: TextosAbono; debe: number; f: FormaAbono; cuentas: CuentaDinero[];
  errorCuentas: string | null; error: string | null; enviando: boolean;
  onCambiar: (x: Partial<FormaAbono>) => void; onEnviar: () => void; onCerrar: () => void;
}) {
  return (
    <Hoja titulo={textos.titulo} subtitulo={textos.subtitulo}
      onCerrar={onCerrar} onEnviar={onEnviar}>
      <CampoMonto etiqueta={textos.etiqueta} valor={f.monto} autoFocus onCambiar={(t) => onCambiar({ monto: escribirMonto(t, f.monto) })} />
      <button type="button" onClick={() => onCambiar({ monto: escribirMonto(debe.toFixed(2)) })}
        className="-mt-2 flex min-h-11 items-center self-start text-sm font-medium text-primary underline-offset-2 hover:underline lg:min-h-0">
        Paga todo ({formatCurrency(debe)})
      </button>
      <CamposDinero f={f} cuentas={cuentas} errorCuentas={errorCuentas} onCambiar={onCambiar} />
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCerrar}>Cancelar</Button>
        <Button type="submit" variant="mint" disabled={enviando}>{textos.boton}</Button>
      </div>
    </Hoja>
  );
}

export function HojaAbono({ nombre, debe, cuentas, errorCuentas, enviando, onAbonar, onCerrar, textos: propios }: HojaAbonoProps) {
  const [f, setF] = useState<FormaAbono>({ monto: '', forma: 'efectivo', cuentaId: '', referencia: '' });
  const [error, setError] = useState<string | null>(null);
  const [fase, setFase] = useState<FaseAbono>('formulario');
  // La deuda de antes de abonar: al guardar, la cuenta se recarga y `debe` ya trae el abono restado.
  const [debeAntes, setDebeAntes] = useState(debe);
  const textos = propios ?? textosAbono(nombre, debe);
  const cambiar = (x: Partial<FormaAbono>) => { setError(null); setF((v) => ({ ...v, ...x })); };
  const montoNum = leerMonto(f.monto) ?? 0;
  const cuentaNombre = cuentas.find((c) => c.id === f.cuentaId)?.nombre ?? null;

  const enviar = async () => {
    if (enviando || fase !== 'formulario') return;
    setError(null);
    setDebeAntes(debe);
    const e = await onAbonar(f);
    if (e) setError(e); else setFase('listo');
  };

  // Un monto inválido se avisa sin pasar por «Procesando».
  if (enviando && fase === 'formulario') {
    return <Hoja titulo={textos.titulo} onCerrar={sinCerrar}><EstadoProcesandoAbono nombre={nombre} monto={montoNum} /></Hoja>;
  }
  if (fase === 'listo') {
    return (
      <Hoja titulo={propios ? propios.titulo : 'Comprobante de abono'} onCerrar={onCerrar}>
        <ConfirmacionAbono nombre={nombre} monto={montoNum} debe={debeAntes} forma={f.forma}
          cuenta={f.forma === 'efectivo' ? null : cuentaNombre} referencia={f.referencia} onCerrar={onCerrar} />
      </Hoja>
    );
  }
  return <FormularioAbono textos={textos} debe={debe} f={f} cuentas={cuentas} errorCuentas={errorCuentas}
    error={error} enviando={enviando} onCambiar={cambiar} onEnviar={() => void enviar()} onCerrar={onCerrar} />;
}
