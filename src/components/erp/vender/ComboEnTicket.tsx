/**
 * ComboEnTicket.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un combo dentro del ticket: «Combo Tortrix × 1 · Q60.00»,
 *            lo que se paga («3 Barbacoa · 3 Picante, docena») y el regalo
 *            («1 Twist · Q0.00»), con «Quitar combo».
 *
 * POR QUÉ EXISTE: El combo se quita entero (si se quita una docena ya no
 *            está completo). Los extras del cliente van como productos
 *            sueltos, aparte. Solo pinta.
 *
 * DEPENDE DE: lib/ticketCombo.ts, lib/lineasMadre.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/TicketVenta.tsx
 * ---------------------------------------------------------------
 */
import { Gift, X } from 'lucide-react';
import type { RolCombo } from '@/lib/comboSchemas';
import { CENTAVOS } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentacion, nombreSabor } from '@/lib/lineasMadre';
import type { GrupoCombo, LineaCombo } from '@/lib/ticketCombo';

interface ComboEnTicketProps {
  grupo: GrupoCombo;
  onQuitar: (no: number) => void;
}

// «3 Barbacoa · 3 Picante» de una línea (por sabor, en su presentación).
function sabores(l: LineaCombo): string {
  return Object.entries(l.componentes).map(([v, porUb]) => {
    const n = Object.values(porUb).reduce((a, b) => a + b, 0);
    const nombre = l.producto.variantes.length > 1 ? nombreSabor(l.producto, v) : l.producto.nombre;
    return `${enPresentacion(n, l.presentacion.factor)} ${nombre}`;
  }).join(' · ');
}

function Lineas({ lineas, rol }: { lineas: LineaCombo[]; rol: RolCombo }) {
  const mias = lineas.filter((l) => l.rol === rol);
  if (mias.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {mias.map((l, i) => (
        <li key={`${l.presentacion.id}:${l.varianteId ?? ''}:${i}`} className="flex items-baseline gap-2">
          {rol === 'regalo' && <Gift size={14} className="flex-none text-mint-dark" aria-label="Regalo" />}
          <span className="min-w-0 flex-1 font-medium">{sabores(l)} <span className="text-muted">({l.presentacion.nombre.toLowerCase()})</span></span>
          <span className="font-semibold tabular">{l.precio === null ? 'Sin precio' : formatCurrency(l.centavos / CENTAVOS)}</span>
        </li>
      ))}
    </ul>
  );
}

export function ComboEnTicket({ grupo, onQuitar }: ComboEnTicketProps) {
  const { instancia, lineas } = grupo;
  return (
    <li className="rounded-card bg-surface px-4 py-3 ring-2 ring-primary-soft">
      <div className="flex items-baseline gap-2 border-b border-line pb-2">
        <span className="min-w-0 flex-1 truncate text-lg font-semibold">
          {instancia.combo.nombre}{instancia.veces > 1 ? ` × ${instancia.veces}` : ''}
        </span>
        <span className="text-lg font-semibold tabular">{formatCurrency(grupo.centavos / CENTAVOS)}</span>
      </div>
      <div className="flex flex-col gap-1.5 py-2">
        <Lineas lineas={lineas} rol="paga" />
        <Lineas lineas={lineas} rol="regalo" />
      </div>
      <button type="button" onClick={() => onQuitar(instancia.no)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface px-3 text-sm font-medium ring-1 ring-line transition hover:bg-primary-soft">
        <X size={14} aria-hidden /> Quitar combo
      </button>
    </li>
  );
}
