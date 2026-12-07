/**
 * BarraPestanasCaja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Barra de pestañas de /caja (Turno actual, Registro de
 *            ventas, Turnos y arqueos, Cuentas y bancos) según los
 *            permisos del usuario activo.
 *
 * POR QUÉ EXISTE: Separa la navegación superior de PantallaCaja.tsx para
 *            mantenerla legible y por debajo de 200 líneas, con botones
 *            de al menos 44 px de alto en celular.
 *
 * DEPENDE DE: lib/cn.ts, lucide-react
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ClipboardCheck, FileText, Landmark, Wallet } from 'lucide-react';
import { useFocoConFlechas } from '@/hooks/useFocoConFlechas';
import { cn } from '@/lib/cn';

export type PestanaCaja = 'turno' | 'ventas' | 'arqueos' | 'cuentas';
export const idTabCaja = (p: PestanaCaja) => `tab-caja-${p}`;
export const idPanelCaja = (p: PestanaCaja) => `panel-caja-${p}`;

interface BarraPestanasCajaProps {
  activa: PestanaCaja;
  verTurnos: boolean;
  verCuentas: boolean;
  pendientes: number;
  onElegir: (p: PestanaCaja) => void;
}

export function BarraPestanasCaja({ activa, verTurnos, verCuentas, pendientes, onElegir }: BarraPestanasCajaProps) {
  const listaRef = useFocoConFlechas<HTMLDivElement>({ clave: (verTurnos ? 2 : 0) + (verCuentas ? 1 : 0) });
  const tab = (id: PestanaCaja, texto: string, Icon: typeof Wallet, badge?: number) => (
    <button key={id} id={idTabCaja(id)} type="button" role="tab" aria-selected={activa === id} aria-controls={idPanelCaja(id)}
      tabIndex={activa === id ? 0 : -1} onClick={() => onElegir(id)} onFocus={() => { if (activa !== id) onElegir(id); }}
      className={cn(
        'inline-flex min-h-11 items-center gap-2 rounded-tile px-3.5 text-sm font-medium transition-colors md:min-h-10',
        activa === id ? 'bg-fuerte text-fuerte-ink shadow-card' : 'text-muted hover:bg-track hover:text-dark',
      )}>
      <Icon size={15} aria-hidden />
      <span>{texto}</span>
      {badge !== undefined && badge > 0 && (
        <span className={cn('tabular rounded-full px-1.5 py-0.5 font-mono text-xs font-medium',
          activa === id ? 'bg-fuerte-ink/15 text-fuerte-ink' : 'bg-gold-soft text-gold-ink')}>{badge}</span>
      )}
    </button>
  );
  return (
    <div ref={listaRef} role="tablist" aria-label="Secciones de caja" className="flex w-fit max-w-full flex-wrap gap-1 rounded-card bg-surface p-1 shadow-card ring-1 ring-line">
      {tab('turno', 'Turno actual', Wallet)}
      {tab('ventas', 'Registro de ventas', FileText)}
      {verTurnos && tab('arqueos', 'Turnos y arqueos', ClipboardCheck, pendientes)}
      {verCuentas && tab('cuentas', 'Cuentas y bancos', Landmark)}
    </div>
  );
}
