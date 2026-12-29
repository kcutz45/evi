/**
 * FaltantesProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: En la cuenta del proveedor: el saldo a favor con su botón para usarlo, y lo que no
 *            llegó con la forma en que se resolvió.
 *
 * POR QUÉ EXISTE: El saldo a favor tiene que verse donde se paga.
 *
 * DEPENDE DE: HojaUsarSaldo.tsx, HojaDeshacerFaltante.tsx, hooks/useFaltantes.ts
 * USADO EN:   components/erp/compras/porPagar/CuentaProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { useFaltantesProveedor } from '@/hooks/useFaltantes';
import { cn } from '@/lib/cn';
import { fechaConAnio } from '@/lib/dates';
import { NOMBRE_FORMA } from '@/lib/faltantes';
import { formatCurrency } from '@/lib/formatCurrency';
import type { FaltanteResuelto } from '@/types/faltantes';
import type { DocumentoPorPagar } from '@/types/porPagar';
import { CifraTabla } from '../../CifraTabla';
import { HojaDeshacerFaltante } from './HojaDeshacerFaltante';
import { HojaUsarSaldo } from './HojaUsarSaldo';

function Fila({ r, onDeshacer }: { r: FaltanteResuelto; onDeshacer?: () => void }) {
  const detalle = [r.nota && `Nota ${r.nota}`, r.cuenta, r.resolvio, r.motivo].filter(Boolean).join(' · ');
  return (
    <li className="flex items-start justify-between gap-3 border-t border-line pt-2.5 first:border-t-0 first:pt-0">
      <div className="min-w-0 flex-1">
        <p className={cn('text-sm font-semibold text-dark', r.anulado && 'text-muted line-through')}>{r.pedido} · {NOMBRE_FORMA[r.como]}</p>
        <p className="break-words text-xs text-muted">{fechaConAnio(r.fecha)} · {detalle}</p>
        {r.anulado && <p className="text-xs font-medium text-gold-ink">Deshecho</p>}
        {r.disponible > 0 && <p className="text-xs font-medium text-mint-dark">Disponible {formatCurrency(r.disponible)}</p>}
        {onDeshacer && r.sePuedeDeshacer && (
          <Button variant="soft" size="md" className="mt-2 min-h-11 px-3.5 lg:h-10 lg:min-h-0" icon={<Undo2 size={14} aria-hidden />} onClick={onDeshacer}>Deshacer</Button>
        )}
      </div>
      <div className={cn('flex-none text-sm font-semibold text-dark', r.anulado && 'text-muted line-through')}><CifraTabla monto={r.monto} /></div>
    </li>
  );
}

function SaldoAFavor({ saldo, onUsar }: { saldo: number; onUsar?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-tile bg-mint-soft px-3.5 py-3 text-mint-ink dark:text-mint-dark">
      <p className="text-sm font-semibold">Saldo a favor <span className="tabular whitespace-nowrap">{formatCurrency(saldo)}</span></p>
      {onUsar ? <Button size="md" onClick={onUsar}>Usar en una compra</Button> : <p className="text-xs">Se usa en su próxima compra al crédito.</p>}
    </div>
  );
}

interface FaltantesProveedorProps {
  companyId: string;
  proveedor: string;
  faltantes: ReturnType<typeof useFaltantesProveedor>;
  pendientes: DocumentoPorPagar[];
  puedeDeshacer: boolean;
  onCambio: () => void;
}

export function FaltantesProveedor({ companyId, proveedor, faltantes: f, pendientes, puedeDeshacer, onCambio }: FaltantesProveedorProps) {
  const [usando, setUsando] = useState(false);
  const [aDeshacer, setADeshacer] = useState<FaltanteResuelto | null>(null);
  if (f.error) return <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink print:hidden">{f.error}</p>;
  if (f.data.length === 0) return null;
  return (
    <section aria-labelledby="titulo-faltantes" className="flex flex-col gap-3 rounded-sheet bg-surface p-3.5 shadow-card ring-1 ring-line md:p-4 print:hidden">
      <h2 id="titulo-faltantes" className="text-base font-semibold text-dark">Lo que no llegó</h2>
      {f.saldo > 0 && <SaldoAFavor saldo={f.saldo} onUsar={pendientes.length > 0 ? () => setUsando(true) : undefined} />}
      <ul className="flex flex-col gap-3">
        {f.data.map((r) => <Fila key={r.id} r={r} onDeshacer={puedeDeshacer ? () => setADeshacer(r) : undefined} />)}
      </ul>
      {usando && <HojaUsarSaldo companyId={companyId} proveedor={proveedor} saldo={f.saldo} pendientes={pendientes} onUsado={onCambio} onCerrar={() => setUsando(false)} />}
      {aDeshacer && <HojaDeshacerFaltante companyId={companyId} resuelto={aDeshacer} onDeshecho={onCambio} onCerrar={() => setADeshacer(null)} />}
    </section>
  );
}
