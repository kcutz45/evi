/**
 * HojaImpresora.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los ajustes de la impresora de tickets, abiertos desde Caja.
 *
 * POR QUÉ EXISTE: Se configuran una vez, antes de empezar a vender.
 *
 * DEPENDE DE: ui/Hoja.tsx, impresion/AjustesImpresora.tsx
 * USADO EN:   caja/turno/ModalesCaja.tsx
 * ---------------------------------------------------------------
 */
import { Hoja } from '@/components/ui/Hoja';
import { AjustesImpresora } from './AjustesImpresora';

export function HojaImpresora({ onCerrar }: { onCerrar: () => void }) {
  return <Hoja centrada titulo="Impresora de tickets" onCerrar={onCerrar}><AjustesImpresora /></Hoja>;
}
