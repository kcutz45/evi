/**
 * CobroMixto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Editor de pago mixto (2 a 4 formas de pago combinadas, ej.
 *            Tarjeta + Efectivo) con botón rápido «Completar resto» y
 *            selección de cuenta bancaria en cada renglón no efectivo.
 *
 * POR QUÉ EXISTE: En caja es común pagar una parte con tarjeta o
 *            transferencia y el resto en efectivo (solo el efectivo da
 *            vuelto). Mantiene HojaCobro debajo de 200 líneas.
 *
 * DEPENDE DE: lib/pagosVenta.ts, lib/formatCurrency.ts, types/facturas.ts
 * USADO EN:   components/erp/vender/HojaCobro.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Building2, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { escribirMonto, formatCurrency } from '@/lib/formatCurrency';
import { faltanteMixtoPara, type LineaPagoMixto, type MetodoCobro } from '@/lib/pagosVenta';
import { RUTA_CUENTAS_DINERO } from '@/lib/routes';
import type { CuentaDinero } from '@/types/facturas';

interface CobroMixtoProps {
  total: number;
  bancos: CuentaDinero[];
  lineas: LineaPagoMixto[];
  onActualizar: (id: number, cambios: Partial<LineaPagoMixto>) => void;
  onAgregar: () => void;
  onQuitar: (id: number) => void;
}

const METODOS: { id: MetodoCobro; nombre: string }[] = [
  { id: 'efectivo', nombre: 'Efectivo' },
  { id: 'tarjeta', nombre: 'Tarjeta' },
  { id: 'transferencia', nombre: 'Transferencia' },
];

function CamposBancoMixto({ linea, bancos, onActualizar }: {
  linea: LineaPagoMixto; bancos: CuentaDinero[]; onActualizar: (c: Partial<LineaPagoMixto>) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <select aria-label="Cuenta de banco" value={linea.cuentaId} onChange={(e) => onActualizar({ cuentaId: e.target.value })}
        className={cn('h-9 rounded-tile bg-surface px-2.5 text-base lg:text-xs font-medium text-dark outline-none ring-1 ring-line focus:ring-2 focus:ring-fuerte')}>
        {bancos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
      </select>
      <input type="text" value={linea.referencia} placeholder="Referencia / voucher (opcional)" aria-label="Referencia"
        onChange={(e) => onActualizar({ referencia: e.target.value })}
        className="h-9 rounded-tile bg-surface px-3 text-base lg:text-xs text-dark outline-none ring-1 ring-line placeholder:text-muted focus:ring-2 focus:ring-fuerte" />
    </div>
  );
}

function FilaMixta({ linea, bancos, resto, puedeQuitar, onActualizar, onQuitar }: {
  linea: LineaPagoMixto; bancos: CuentaDinero[]; resto: number; puedeQuitar: boolean;
  onActualizar: (cambios: Partial<LineaPagoMixto>) => void; onQuitar: () => void;
}) {
  return (
    <li className="flex flex-col gap-2 rounded-tile bg-light p-3 ring-1 ring-line">
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Forma de pago" value={linea.metodo}
          onChange={(e) => {
            const metodo = e.target.value as MetodoCobro;
            onActualizar({ metodo, cuentaId: metodo === 'efectivo' ? '' : linea.cuentaId || bancos[0]?.id || '' });
          }}
          className="h-10 rounded-tile bg-surface px-2.5 text-base lg:text-sm font-medium text-dark outline-none ring-1 ring-line focus:ring-2 focus:ring-fuerte">
          {METODOS.map((m) => <option key={m.id} value={m.id} disabled={m.id !== 'efectivo' && bancos.length === 0}>{m.nombre}</option>)}
        </select>
        <div className="flex min-w-[8rem] flex-1 items-center gap-1.5 rounded-tile bg-surface px-3 ring-1 ring-line focus-within:ring-2 focus-within:ring-fuerte">
          <span className="text-xs font-semibold text-muted">Q</span>
          <input type="text" inputMode="decimal" autoComplete="off" value={linea.monto} placeholder="0.00"
            aria-label={`Monto en ${linea.metodo}`} onFocus={(e) => e.target.select()}
            onChange={(e) => onActualizar({ monto: escribirMonto(e.target.value, linea.monto) })}
            className="tabular h-10 min-w-0 flex-1 bg-transparent text-base lg:text-sm font-semibold text-dark outline-none" />
        </div>
        {resto > 0 && (
          <button type="button" onClick={() => onActualizar({ monto: resto.toFixed(2) })}
            className="tabular h-9 rounded-tile bg-surface px-2.5 text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track">
            Resto {formatCurrency(resto)}
          </button>
        )}
        {puedeQuitar && (
          <button type="button" aria-label="Quitar forma de pago" onClick={onQuitar}
            className="grid size-9 place-items-center rounded-tile text-muted transition-colors hover:bg-track hover:text-dark">
            <Trash2 size={15} aria-hidden />
          </button>
        )}
      </div>
      {linea.metodo !== 'efectivo' && <CamposBancoMixto linea={linea} bancos={bancos} onActualizar={onActualizar} />}
    </li>
  );
}

export function CobroMixto({ total, bancos, lineas, onActualizar, onAgregar, onQuitar }: CobroMixtoProps) {
  if (bancos.length === 0) {
    return (
      <div role="alert" className="flex flex-col gap-2 rounded-card bg-gold-soft p-4 text-sm text-gold-ink ring-1 ring-gold-dark/20">
        <p className="font-semibold">Agregue una cuenta de banco</p>
        <p className="text-xs font-normal opacity-90">Para combinar efectivo con tarjeta o transferencia necesita al menos una cuenta bancaria.</p>
        <Link href={RUTA_CUENTAS_DINERO} className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold underline">
          <Building2 size={14} aria-hidden /> Ir a Cuentas de dinero
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2.5">
      <ul className="flex flex-col gap-2">
        {lineas.map((l) => (
          <FilaMixta key={l.id} linea={l} bancos={bancos} resto={faltanteMixtoPara(total, lineas, l.id)}
            puedeQuitar={lineas.length > 2} onActualizar={(c) => onActualizar(l.id, c)} onQuitar={() => onQuitar(l.id)} />
        ))}
      </ul>
      {lineas.length < 4 && (
        <Button variant="soft" icon={<Plus size={14} aria-hidden />} onClick={onAgregar} className="w-fit">
          Agregar otra forma de pago
        </Button>
      )}
    </div>
  );
}
