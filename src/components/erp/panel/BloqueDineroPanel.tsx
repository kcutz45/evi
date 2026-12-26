/**
 * BloqueDineroPanel.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Bloque «Dinero disponible» del Panel real: separa con
 *            claridad el turno abierto de caja (efectivo esperado) de
 *            las cuentas registradas y su saldo en el libro.
 *
 * POR QUÉ EXISTE: Ronda 17 (punto 90): «Cajón» en el libro y el efectivo
 *            del turno abierto son montos distintos; nunca se suman ni se
 *            muestran como si fueran lo mismo.
 *
 * DEPENDE DE: CifraTabla.tsx, MarcoBloquePanel.tsx, lib/panelBloques.ts
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import { formatCurrency } from '@/lib/formatCurrency';
import type { DineroPanel } from '@/lib/panelBloques';
import { RUTA_CUENTAS_DINERO } from '@/lib/routes';
import { MarcoBloquePanel, type ControlesAjusteBloque } from './MarcoBloquePanel';

const NOMBRE_TIPO: Record<DineroPanel['cuentas'][number]['tipo'], string> = {
  efectivo: 'Efectivo',
  banco: 'Banco',
  tarjeta: 'Tarjeta',
  billetera: 'Billetera',
};

interface BloqueDineroPanelProps {
  dinero: DineroPanel;
  ajuste?: ControlesAjusteBloque;
}

export function BloqueDineroPanel({ dinero, ajuste }: BloqueDineroPanelProps) {
  return (
    <MarcoBloquePanel id="bloque-dinero" titulo="Dinero disponible" enlace={{ href: RUTA_CUENTAS_DINERO }} ajuste={ajuste}>
      {dinero.cajaAbierta && (
        <p className="rounded-tile bg-mint-soft px-3 py-2 text-xs font-medium text-mint-ink dark:text-mint-dark">
          {dinero.cajaAbierta.nombre} · turno abierto · <strong className="tabular font-semibold">{formatCurrency(dinero.cajaAbierta.esperado)}</strong> en efectivo
        </p>
      )}
      {dinero.cuentas.length === 0 ? (
        <p className="text-sm text-muted">Todavía no hay cuentas registradas.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {dinero.cuentas.map((c) => (
            <li key={c.id} className="flex items-start gap-2.5 py-2 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium leading-snug text-dark">{c.nombre}</p>
                <p className="text-xs text-muted">{NOMBRE_TIPO[c.tipo]}</p>
              </div>
              <span className="w-28 flex-none text-sm font-semibold text-dark">
                <CifraTabla monto={c.saldo} />
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center justify-between border-t border-line pt-2 text-xs">
        <span className="font-medium text-muted">Total en cuentas</span>
        <span className="w-28 font-semibold text-dark"><CifraTabla monto={dinero.total} /></span>
      </div>
    </MarcoBloquePanel>
  );
}
