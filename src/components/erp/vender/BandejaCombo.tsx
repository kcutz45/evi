/**
 * BandejaCombo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Bandeja viva dentro de HojaVenderCombo que muestra los
 *            sabores ya elegidos para Pagadas y Regalo en chips
 *            removibles, igual que BandejaProducto en ventas sueltas.
 *
 * POR QUÉ EXISTE: Al armar un combo con varios sabores y 2 pestañas,
 *            ver de un vistazo qué llevás en Pagadas y qué en Regalo
 *            evita cambiar de pestaña para revisar o corregir errores.
 *
 * DEPENDE DE: lib/ticketCombo.ts, lib/cn.ts
 * USADO EN:   components/erp/vender/HojaVenderCombo.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Gift, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { RenglonCombo } from '@/lib/ticketCombo';

interface BandejaComboProps {
  renglones: RenglonCombo[];
  cant: Record<string, number>;
  onQuitar: (clave: string) => void;
  onLimpiar: () => void;
}

export function BandejaCombo({ renglones, cant, onQuitar, onLimpiar }: BandejaComboProps) {
  const elegidos = renglones.filter((r) => (cant[r.clave] ?? 0) > 0);
  if (elegidos.length === 0) return null;
  const totalPaga = elegidos.filter((r) => r.rol === 'paga').reduce((a, r) => a + (cant[r.clave] ?? 0), 0);
  const totalRegalo = elegidos.filter((r) => r.rol === 'regalo').reduce((a, r) => a + (cant[r.clave] ?? 0), 0);

  return (
    <section aria-label="Armado actual del combo" className="flex flex-col gap-2 rounded-tile bg-light p-3 ring-1 ring-line">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="tabular font-medium text-muted">
          En este combo: {totalPaga} pagada{totalPaga === 1 ? '' : 's'}
          {totalRegalo > 0 ? ` · ${totalRegalo} de regalo` : ''}
        </span>
        <button type="button" tabIndex={-1} onClick={onLimpiar} className="text-muted underline hover:text-dark">
          Limpiar
        </button>
      </div>
      <ul className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
        {elegidos.map((r) => (
          <li key={r.clave} className={cn(
            'inline-flex items-center gap-1.5 rounded-tile py-1 pl-2.5 pr-1.5 text-xs ring-1',
            r.rol === 'regalo' ? 'bg-mint-soft text-mint-dark ring-mint-dark/25' : 'bg-surface text-dark ring-line',
          )}>
            {r.rol === 'regalo' && <Gift size={11} aria-hidden />}
            <span className="tabular font-semibold">{cant[r.clave]}×</span>
            <span className="font-medium">{r.nombre}</span>
            {r.rol === 'regalo' && <span className="text-xs font-medium opacity-80">regalo</span>}
            <button type="button" aria-label={`Quitar ${r.nombre}`} onClick={() => onQuitar(r.clave)}
              className="grid size-5 place-items-center rounded opacity-70 transition-colors hover:bg-track hover:opacity-100">
              <X size={12} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
