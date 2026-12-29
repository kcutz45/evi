/**
 * EntregarFondos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Responder una solicitud de fondos: el Dueño elige de qué
 *            cuenta salen y los entrega, o la rechaza.
 *
 * POR QUÉ EXISTE: Aprobar fondos es trasladar dinero, así que además del
 *            sí hace falta la cuenta (67_solicitar_fondos.sql).
 *
 * DEPENDE DE: components/ui (Button, CampoSelect, Input)
 * USADO EN:   components/erp/pendientes/TarjetaAutorizacion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CampoSelect } from '@/components/ui/CampoSelect';
import { Input } from '@/components/ui/Input';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Autorizacion } from '@/types/clientes';
import type { CuentaDinero } from '@/types/facturas';

export interface FondosPendientes {
  /** Solo el Dueño entrega; los demás que deciden solo pueden rechazar. */
  esDueno: boolean;
  cuentas: CuentaDinero[];
  errorCuentas: string | null;
  onEntregar: (id: string, desdeCuentaId: string, nota: string) => Promise<string | null>;
}

interface EntregarFondosProps {
  a: Autorizacion;
  fondos: FondosPendientes;
  decidiendo: boolean;
  onDecidir: (aprobar: boolean, nota: string) => Promise<string | null>;
}

const textoCuenta = (c: CuentaDinero) => (c.saldo === undefined ? c.nombre : `${c.nombre} · ${formatCurrency(c.saldo)}`);

export function EntregarFondos({ a, fondos, decidiendo, onDecidir }: EntregarFondosProps) {
  const [desde, setDesde] = useState('');
  const [nota, setNota] = useState('');
  const [error, setError] = useState<string | null>(null);
  const opciones = fondos.cuentas.filter((c) => c.id !== a.cuentaId && (c.tipo === 'banco' || c.tipo === 'efectivo'));
  const responder = async (accion: () => Promise<string | null>) => { setError(null); setError(await accion()); };
  const entregar = () => {
    if (!desde) { setError('Seleccione de qué cuenta salen los fondos.'); return; }
    void responder(() => fondos.onEntregar(a.id, desde, nota));
  };
  const aviso = error ?? fondos.errorCuentas;
  return (
    <div className="flex flex-col gap-2 border-t border-line pt-3">
      {fondos.esDueno
        ? <CampoSelect label="Sale de" value={desde} onChange={(v) => { setError(null); setDesde(v); }} disabled={decidiendo}
            opciones={[{ valor: '', texto: opciones.length ? 'Seleccione la cuenta' : 'No hay otra cuenta' }, ...opciones.map((c) => ({ valor: c.id, texto: textoCuenta(c) }))]} />
        : <p className="text-sm text-muted">Solo el Dueño entrega fondos.</p>}
      <Input label="Nota (opcional)" value={nota} onChange={(e) => setNota(e.target.value)} autoComplete="off" />
      {aviso && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{aviso}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="soft" disabled={decidiendo} onClick={() => void responder(() => onDecidir(false, nota))}>Rechazar</Button>
        {fondos.esDueno && <Button variant="mint" disabled={decidiendo} onClick={entregar}>{decidiendo ? 'Guardando…' : 'Entregar fondos'}</Button>}
      </div>
    </div>
  );
}
