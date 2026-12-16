/**
 * HojaCredito.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El Dueño decide el fiado de un cliente: hasta cuánto se le
 *            fía, en cuántos días paga, o bloquearlo.
 *
 * POR QUÉ EXISTE: Se fía solo a quien tiene límite; si una venta lo
 *            pasa, el Dueño la autoriza desde Pendientes (decidido con el
 *            dueño, 7-dic-2026). La base solo deja cambiarlo al Dueño.
 *
 * DEPENDE DE: components/ui (Hoja, CampoMonto, Input, Button), lib/fiado.ts
 * USADO EN:   components/erp/clientes/PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CampoMonto } from '@/components/ui/CampoMonto';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { MAX_DIAS_CREDITO } from '@/lib/constants';
import type { FormaCredito } from '@/lib/fiado';
import { escribirMonto } from '@/lib/formatCurrency';

interface HojaCreditoProps {
  nombre: string;
  inicial: FormaCredito;
  enviando: boolean;
  onGuardar: (f: FormaCredito) => Promise<string | null>;
  onCerrar: () => void;
}

export function HojaCredito({ nombre, inicial, enviando, onGuardar, onCerrar }: HojaCreditoProps) {
  const [f, setF] = useState<FormaCredito>(inicial);
  const [error, setError] = useState<string | null>(null);
  const enviar = async () => {
    if (enviando) return;
    setError(null);
    const e = await onGuardar(f);
    if (e) setError(e); else onCerrar();
  };
  return (
    <Hoja titulo={`Crédito de ${nombre}`} subtitulo="Límite en 0 = sin crédito. Si una venta pasa el límite, te llega a Pendientes para autorizarla."
      onCerrar={onCerrar} onEnviar={() => void enviar()}>
      <CampoMonto etiqueta="¿Cuál es su límite de crédito?" valor={f.limite} autoFocus
        onCambiar={(t) => setF((x) => ({ ...x, limite: escribirMonto(t, x.limite) }))} />
      <Input label="Días para pagar" type="number" inputMode="numeric" min={0} max={MAX_DIAS_CREDITO} value={f.dias}
        onChange={(e) => setF((x) => ({ ...x, dias: e.target.value }))} hint="0 = sin plazo fijo. Después de estos días, la venta sale como vencida." />
      <label className={cn('flex min-h-11 cursor-pointer items-center gap-3 rounded-tile px-3 py-2 ring-1',
        f.bloqueado ? 'bg-gold-soft text-gold-ink ring-gold-dark/25' : 'bg-surface text-dark ring-line')}>
        <input type="checkbox" checked={f.bloqueado} onChange={(e) => setF((x) => ({ ...x, bloqueado: e.target.checked }))}
          className="size-5 accent-current" />
        <span className="text-sm font-medium">Bloquear crédito (puede seguir comprando al contado)</span>
      </label>
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCerrar}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
      </div>
    </Hoja>
  );
}
