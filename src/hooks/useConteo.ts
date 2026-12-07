/**
 * useConteo.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El conteo de billetes y monedas mientras se llena: poner
 *            una cantidad, sumar o restar uno, el total y empezar de nuevo.
 *
 * POR QUÉ EXISTE: Abrir caja (fondo) y cerrar caja (cierre a ciegas)
 *            cuentan con la misma ventana.
 *
 * DEPENDE DE: lib/conteoCaja.ts
 * USADO EN:   components/erp/caja/turno/HojaAbrirCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useState } from 'react';
import { piezasValidas, totalConteo } from '@/lib/conteoCaja';
import type { Conteo, Denominacion } from '@/types/ventas';

export function useConteo() {
  const [conteo, setConteo] = useState<Conteo>({});
  const poner = useCallback((d: Denominacion, piezas: number) => {
    setConteo((c) => ({ ...c, [d]: piezasValidas(piezas) }));
  }, []);
  const sumar = useCallback((d: Denominacion, cambio: number) => {
    setConteo((c) => ({ ...c, [d]: piezasValidas((c[d] ?? 0) + cambio) }));
  }, []);
  const reiniciar = useCallback(() => setConteo({}), []);
  return { conteo, total: totalConteo(conteo), poner, sumar, reiniciar };
}
