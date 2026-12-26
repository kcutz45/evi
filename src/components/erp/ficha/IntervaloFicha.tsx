/**
 * IntervaloFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Selector de fechas de una ficha: hoy, 7 días, mes, año o fechas propias.
 *
 * POR QUÉ EXISTE: Producto y cliente usan el mismo.
 *
 * DEPENDE DE:Segmentado, ui/Input, hooks/usePeriodoFicha.ts
 * USADO EN:  EstadisticasFicha.tsx (producto), ComprasCliente.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Input } from '@/components/ui/Input';
import type { PeriodoElegido } from '@/hooks/usePeriodoFicha';
import { OPCIONES_PERIODO } from '@/lib/fichaResumen';
import { Segmentado } from '../Segmentado';

export function IntervaloFicha({ v }: { v: PeriodoElegido }) {
  const { propio, cambiarPropio } = v;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <Segmentado etiqueta="Intervalo" opciones={OPCIONES_PERIODO} valor={v.periodo} onCambiar={v.cambiarPeriodo} />
      {v.periodo === 'fechas' && (
        <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
          <Input type="date" label="Desde" value={propio.desde} max={propio.hasta} onChange={(e) => e.target.value && cambiarPropio({ ...propio, desde: e.target.value })} />
          <Input type="date" label="Hasta" value={propio.hasta} min={propio.desde} onChange={(e) => e.target.value && cambiarPropio({ ...propio, hasta: e.target.value })} />
        </div>
      )}
    </div>
  );
}
