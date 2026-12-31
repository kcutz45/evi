/**
 * PanelFijos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los gastos fijos con su próxima fecha, para pagarlos o editarlos.
 *
 * POR QUÉ EXISTE: Que el alquiler o la luz no se olviden. El orden es por
 *            fecha: arriba, lo que toca primero.
 *
 * DEPENDE DE: lib/gastos.ts, components/ui/Button.tsx
 * USADO EN:   ./PantallaGastos.tsx
 * ---------------------------------------------------------------
 */
import { Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { textoCada, textoVence } from '@/lib/gastos';
import type { GastoFijo } from '@/types/gastos';

interface PanelFijosProps {
  fijos: GastoFijo[];
  administra: boolean;
  onAgregar: () => void;
  onPagar: (f: GastoFijo) => void;
  onEditar: (f: GastoFijo) => void;
}

function Fijo({ f, administra, onPagar, onEditar }: { f: GastoFijo; administra: boolean; onPagar: () => void; onEditar: () => void }) {
  const hoy = hoyGT();
  return (
    <li className="flex items-center gap-2 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium text-dark">{f.nombre}</p>
        <p className="tabular text-xs text-muted">{formatCurrency(f.monto)} · {textoCada(f.cada).toLowerCase()}</p>
        <p className={cn('text-xs', f.vence <= hoy ? 'font-medium text-gold-ink' : 'text-muted')}>{textoVence(f.vence, hoy)}</p>
      </div>
      {administra && (
        <>
          <button type="button" onClick={onEditar} aria-label={`Editar ${f.nombre}`} className="grid size-11 flex-none place-items-center rounded-tile text-muted hover:bg-light hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Pencil size={16} aria-hidden /></button>
          <Button variant="soft" onClick={onPagar} aria-label={`Pagar ${f.nombre}`}>Pagar</Button>
        </>
      )}
    </li>
  );
}

export function PanelFijos({ fijos, administra, onAgregar, onPagar, onEditar }: PanelFijosProps) {
  return (
    <section aria-label="Gastos fijos" className="overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <header className="flex items-center justify-between gap-2 border-b border-line py-1.5 pl-4 pr-2">
        <h2 className="text-sm font-semibold text-dark">Gastos fijos</h2>
        {administra && <Button variant="ghost" onClick={onAgregar} icon={<Plus size={16} aria-hidden />}>Agregar</Button>}
      </header>
      {fijos.length === 0
        ? <p className="px-4 py-5 text-sm text-muted">Agregue el alquiler, la luz o el internet y reciba un aviso cuando toque pagarlos.</p>
        : <ul className="divide-y divide-line">{fijos.map((f) => <Fijo key={f.id} f={f} administra={administra} onPagar={() => onPagar(f)} onEditar={() => onEditar(f)} />)}</ul>}
    </section>
  );
}
