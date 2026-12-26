/**
 * CobroBanco.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Campos para cobrar por Tarjeta o Transferencia dentro de
 *            HojaCobro: selector de cuenta bancaria de /caja/cuentas y
 *            número de voucher o referencia opcional.
 *
 * POR QUÉ EXISTE: Decisión 4 (docs/ERP_VENTAS.md): tarjeta y
 *            transferencia siempre caen a una cuenta de banco, nunca al
 *            cajón. Sin cuentas bancarias, avisa con enlace directo.
 *
 * DEPENDE DE: components/ui/Input.tsx, lib/routes.ts, types/facturas.ts
 * USADO EN:   components/erp/vender/HojaCobro.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Building2 } from 'lucide-react';
import Link from 'next/link';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { tieneMouse } from '@/lib/dispositivo';
import { RUTA_CUENTAS_DINERO } from '@/lib/routes';
import type { CuentaDinero } from '@/types/facturas';

interface CobroBancoProps {
  modo: 'tarjeta' | 'transferencia';
  bancos: CuentaDinero[];
  cuentaId: string;
  referencia: string;
  onCuenta: (id: string) => void;
  onReferencia: (t: string) => void;
}

export function CobroBanco({ modo, bancos, cuentaId, referencia, onCuenta, onReferencia }: CobroBancoProps) {
  if (bancos.length === 0) {
    return (
      <div role="alert" className="flex flex-col gap-2 rounded-card bg-gold-soft p-4 text-sm text-gold-ink ring-1 ring-gold-dark/20">
        <p className="font-semibold">Agregue una cuenta de banco</p>
        <p className="text-xs font-normal opacity-90">
          Los pagos con tarjeta y transferencia nunca entran al cajón: necesitan una cuenta bancaria registrada.
        </p>
        <Link href={RUTA_CUENTAS_DINERO} className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold underline">
          <Building2 size={14} aria-hidden /> Ir a Cuentas de dinero
        </Link>
      </div>
    );
  }

  const etiquetaRef = modo === 'tarjeta' ? 'N.º de autorización o voucher (opcional)' : 'N.º de transferencia o boleta (opcional)';
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted">¿A qué cuenta de banco entra?</span>
        <div role="radiogroup" aria-label="Cuenta de banco" className="flex flex-wrap gap-2">
          {bancos.map((b) => (
            <button key={b.id} type="button" role="radio" aria-checked={b.id === cuentaId} onClick={() => onCuenta(b.id)}
              className={cn(
                'inline-flex min-h-[42px] items-center gap-2 rounded-tile px-3.5 text-sm font-medium ring-1 transition-colors',
                b.id === cuentaId ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-light text-dark ring-line hover:bg-track',
              )}>
              <Building2 size={15} aria-hidden />
              <span>{b.nombre}</span>
            </button>
          ))}
        </div>
      </div>
      <Input label={etiquetaRef} placeholder={modo === 'tarjeta' ? 'Ej. 482910' : 'Ej. TR-903214'} value={referencia} autoFocus={tieneMouse()}
        onChange={(e) => onReferencia(e.target.value)} />
    </div>
  );
}
