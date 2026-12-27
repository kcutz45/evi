/**
 * CamposLote.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lote y vencimiento escondidos tras un botón chico
 *            («Lote y vencimiento»); al abrirlo, dos campos en línea.
 *
 * POR QUÉ EXISTE: Quien recibe va con prisa: casi nunca lo anota en el
 *            momento y bodega lo completa después en Inventario → Lotes
 *            pendientes. Así no ocupa pantalla, pero se puede anotar de
 *            una vez si da tiempo. BOTON_CHIP lo comparte el botón de
 *            bonificación para que se vean parejos.
 *
 * USADO EN:   components/erp/compras/recepcion/FilaRecepcion.tsx,
 *             components/erp/compras/recepcion/BonificacionesLinea.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CalendarClock, X } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { tieneMouse } from '@/lib/dispositivo';
import { CAMPO } from '../../inventario/CampoFila';

// Botón de acción de la línea: "+ Lote y vencimiento", "+ Bonificación".
export const BOTON_CHIP = 'inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full px-3.5 text-xs font-medium ring-1 transition-colors lg:h-9 lg:min-h-0';

interface CamposLoteProps {
  lote: string;
  vence: string;
  onCambiar: (cambio: { lote?: string; vence?: string }) => void;
}

export function CamposLote({ lote, vence, onCambiar }: CamposLoteProps) {
  const [abierto, setAbierto] = useState(Boolean(lote || vence));
  // El foco va al lote solo cuando la persona lo abre, no al volver a la línea.
  const [foco, setFoco] = useState(false);
  if (!abierto) {
    return (
      <button type="button" onClick={() => { setAbierto(true); setFoco(true); }} title="Si no lo anota, bodega lo completa después"
        className={cn(BOTON_CHIP, 'bg-surface text-muted ring-line hover:text-dark hover:ring-dark')}>
        <CalendarClock size={14} aria-hidden /> Lote y vencimiento
      </button>
    );
  }
  // Cerrar lo deja vacío: vuelve a quedar pendiente.
  const cerrar = () => { onCambiar({ lote: '', vence: '' }); setAbierto(false); };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="w-32"><input value={lote} onChange={(e) => onCambiar({ lote: e.target.value })} placeholder="Lote" aria-label="Lote" autoFocus={foco && tieneMouse()} className={cn(CAMPO, 'min-h-11 lg:h-9 lg:min-h-0')} /></div>
      <div className="w-40"><input type="date" value={vence} onChange={(e) => onCambiar({ vence: e.target.value })} aria-label="Vence" className={cn(CAMPO, 'min-h-11 lg:h-9 lg:min-h-0')} /></div>
      <button type="button" onClick={cerrar} aria-label="Dejar el lote pendiente" title="Dejar pendiente"
        className="grid size-11 place-items-center rounded-tile text-muted hover:bg-light hover:text-dark lg:size-9"><X size={16} aria-hidden /></button>
    </div>
  );
}
