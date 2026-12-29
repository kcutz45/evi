/**
 * TarjetaAutorizacion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una solicitud de autorización: qué se pide (fiar de más,
 *            descuento…), quién, por cuánto y para qué cliente. Quien
 *            decide la aprueba o la rechaza con una nota opcional.
 *
 * POR QUÉ EXISTE: Fase 5: si una venta pasa el límite de fiado del
 *            cliente, el Dueño la autoriza desde aquí.
 *
 * DEPENDE DE: components/ui (Badge, Button, Input), lib/fiado.ts,
 *             lib/formatCurrency.ts, types/clientes.ts, EntregarFondos.tsx
 * USADO EN:   components/erp/pendientes/PantallaPendientes.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { fechaCuenta } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Autorizacion } from '@/types/clientes';
import { EntregarFondos, type FondosPendientes } from './EntregarFondos';

const TIPOS: Record<string, string> = {
  credito: 'Crédito arriba del límite', descuento: 'Descuento', bajo_costo: 'Vender bajo el costo', anulacion: 'Anular',
  devolucion: 'Devolución', precio: 'Cambio de precio', merma: 'Merma', diferencia_caja: 'Diferencia de caja',
  liquidacion: 'Liquidación', pago_proveedor: 'Pago a proveedor', promocion: 'Promoción', intercompania: 'Entre empresas',
  fondos: 'Solicitud de fondos',
};
const ESTADOS: Record<string, [string, BadgeTone]> = {
  pendiente: ['Esperando', 'gold'], aprobada: ['Aprobada', 'mint'], rechazada: ['Rechazada', 'neutral'], vencida: ['Vencida', 'neutral'],
};

function Detalle({ a }: { a: Autorizacion }) {
  const partes = [
    a.cliente ? `Cliente: ${a.cliente}` : null,
    a.cuenta ? `Para ${a.cuenta}` : null,
    a.total !== null ? `Venta de ${formatCurrency(a.total)}` : null,
    a.monto !== null ? `${a.tipo === 'credito' ? 'A crédito' : 'Monto'}: ${formatCurrency(a.monto)}` : null,
    a.porcentaje !== null ? `${a.porcentaje} %` : null,
  ].filter((x): x is string => Boolean(x));
  return (
    <p className="grid grid-cols-1 gap-0.5 text-sm text-dark sm:flex sm:flex-wrap sm:items-baseline sm:gap-x-1.5">
      {partes.map((p, i) => (
        <span key={`${i}-${p}`} className="max-w-full truncate">
          {i > 0 && <span className="mr-1.5 hidden text-muted sm:inline" aria-hidden>·</span>}
          {p}
        </span>
      ))}
    </p>
  );
}

interface DecisionProps {
  decidiendo: boolean;
  onDecidir: (aprobar: boolean, nota: string) => Promise<string | null>;
}

function Decision({ decidiendo, onDecidir }: DecisionProps) {
  const [nota, setNota] = useState('');
  const [error, setError] = useState<string | null>(null);
  const decidir = async (aprobar: boolean) => {
    setError(null);
    setError(await onDecidir(aprobar, nota));
  };
  return (
    <div className="flex flex-col gap-2 border-t border-line pt-3">
      <Input label="Nota (opcional)" value={nota} onChange={(e) => setNota(e.target.value)} autoComplete="off" placeholder="Ej. que pague el viernes" />
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="soft" disabled={decidiendo} onClick={() => void decidir(false)}>Rechazar</Button>
        <Button variant="mint" disabled={decidiendo} onClick={() => void decidir(true)}>{decidiendo ? 'Guardando…' : 'Aprobar'}</Button>
      </div>
    </div>
  );
}

interface TarjetaAutorizacionProps extends DecisionProps {
  autorizacion: Autorizacion;
  puedeDecidir: boolean;
  fondos: FondosPendientes;
}

export function TarjetaAutorizacion({ autorizacion: a, puedeDecidir, decidiendo, onDecidir, fondos }: TarjetaAutorizacionProps) {
  const [estado, tono] = ESTADOS[a.estado] ?? [a.estado, 'neutral'];
  // La base decide si quien pidió puede aprobarse (solo el dueño general);
  // si no, responde NO_PUEDE_AUTORIZARSE y se muestra en la tarjeta.
  const decide = puedeDecidir && a.estado === 'pendiente';
  return (
    <li className="flex flex-col gap-2 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-semibold text-dark">{TIPOS[a.tipo] ?? a.tipo}</p>
        <Badge tone={tono}>{estado}</Badge>
      </div>
      <Detalle a={a} />
      <p className="text-xs text-muted">Pidió {a.mia ? 'usted' : a.pidio} · {fechaCuenta(a.pedidaEn)}{a.motivo && ` · «${a.motivo}»`}</p>
      {a.nota && <p className="text-xs text-muted">Nota: {a.nota}</p>}
      {decide && (a.tipo === 'fondos'
        ? <EntregarFondos a={a} fondos={fondos} decidiendo={decidiendo} onDecidir={onDecidir} />
        : <Decision decidiendo={decidiendo} onDecidir={onDecidir} />)}
    </li>
  );
}
