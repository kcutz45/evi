/**
 * BarraPestanasCaja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Barra de pestañas de /caja (Turno actual, Registro de
 *            ventas, Turnos y arqueos, Transferencias, Cuentas y
 *            bancos) en una fila deslizable en celular/tablet y ← → en PC.
 *
 * POR QUÉ EXISTE: Separa la navegación superior de PantallaCaja.tsx para
 *            mantenerla legible, con botones >= 44 px hasta tablet, la
 *            pestaña activa visible y pista visual cuando hay más a la derecha.
 *
 * DEPENDE DE: hooks/useFocoConFlechas.ts, hooks/useDesbordeDerecho.ts, lib/cn.ts, lucide-react
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeftRight, ClipboardCheck, FileText, Landmark, Wallet } from 'lucide-react';
import { useEffect } from 'react';
import { useDesbordeDerecho } from '@/hooks/useDesbordeDerecho';
import { useFocoConFlechas } from '@/hooks/useFocoConFlechas';
import { cn } from '@/lib/cn';

export type PestanaCaja = 'turno' | 'ventas' | 'arqueos' | 'transferencias' | 'cuentas';
export const idTabCaja = (p: PestanaCaja) => `tab-caja-${p}`;
export const idPanelCaja = (p: PestanaCaja) => `panel-caja-${p}`;

interface BarraPestanasCajaProps {
  activa: PestanaCaja;
  verTurnos: boolean;
  verCuentas: boolean;
  pendientes: number;
  porConfirmar: number | null;
  onElegir: (p: PestanaCaja) => void;
}

export function BarraPestanasCaja({ activa, verTurnos, verCuentas, pendientes, porConfirmar, onElegir }: BarraPestanasCajaProps) {
  const clave = (verTurnos ? 2 : 0) + (porConfirmar !== null ? 4 : 0) + (verCuentas ? 1 : 0);
  const listaRef = useFocoConFlechas<HTMLDivElement>({ clave });
  const { hayMas, revisar } = useDesbordeDerecho(listaRef, `${clave}|${pendientes ?? ''}|${porConfirmar ?? ''}`);
  useEffect(() => {
    listaRef.current?.querySelector<HTMLElement>(`#${idTabCaja(activa)}`)?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
  }, [activa, listaRef]);
  const tab = (id: PestanaCaja, texto: string, Icon: typeof Wallet, badge?: number) => (
    <button key={id} id={idTabCaja(id)} type="button" role="tab" aria-selected={activa === id} aria-controls={idPanelCaja(id)}
      tabIndex={activa === id ? 0 : -1} onClick={() => onElegir(id)} onFocus={() => { if (activa !== id) onElegir(id); }}
      className={cn(
        'inline-flex min-h-11 shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-tile px-3 text-xs font-medium transition-colors md:px-2.5 md:text-sm lg:min-h-10 lg:px-3.5',
        activa === id ? 'bg-primary-soft font-semibold text-primary dark:text-dark' : 'text-muted hover:bg-track hover:text-dark',
      )}>
      <Icon size={15} aria-hidden /><span>{texto}</span>
      {badge !== undefined && badge > 0 && (
        <span className={cn('tabular rounded-full px-1.5 py-0.5 text-xs font-medium', activa === id ? 'bg-primary text-white' : 'bg-gold-soft text-gold-ink')}>{badge}</span>
      )}
    </button>
  );
  return (
    <div className={cn('relative w-full max-w-full md:w-fit',
      hayMas && 'after:pointer-events-none after:absolute after:inset-y-1 after:right-1 after:w-8 after:rounded-r-tile after:bg-gradient-to-r after:from-transparent after:to-surface')}>
      <div ref={listaRef} role="tablist" aria-label="Secciones de caja" onScroll={revisar}
        className="sin-barra flex w-full max-w-full snap-x flex-nowrap gap-1 overflow-x-auto rounded-card bg-surface p-1 shadow-card ring-1 ring-line md:w-fit">
        {tab('turno', 'Turno actual', Wallet)}{tab('ventas', 'Registro de ventas', FileText)}
        {verTurnos && tab('arqueos', 'Turnos y arqueos', ClipboardCheck, pendientes)}
        {porConfirmar !== null && tab('transferencias', 'Transferencias', ArrowLeftRight, porConfirmar)}
        {verCuentas && tab('cuentas', 'Cuentas y bancos', Landmark)}
      </div>
    </div>
  );
}
