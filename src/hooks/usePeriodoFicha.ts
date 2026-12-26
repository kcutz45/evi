/**
 * usePeriodoFicha.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El intervalo elegido en una ficha (hoy, este mes, fechas propias) y sus dos fechas.
 *
 * POR QUÉ EXISTE: El producto y el cliente eligen fechas igual.
 *
 * DEPENDE DE:lib/fichaResumen.ts, lib/dates.ts
 * USADO EN:  hooks/useVentasProducto.ts, hooks/useComprasCliente.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { hoyGT } from '@/lib/dates';
import { rangoFicha, type PeriodoFicha, type Rango } from '@/lib/fichaResumen';

export function usePeriodoFicha(inicial: PeriodoFicha) {
  const [periodo, setPeriodo] = useState<PeriodoFicha>(inicial);
  const [propio, setPropio] = useState<Rango>(() => ({ desde: `${hoyGT().slice(0, 7)}-01`, hasta: hoyGT() }));
  const { desde, hasta } = rangoFicha(periodo, propio);
  return { periodo, cambiarPeriodo: setPeriodo, propio, cambiarPropio: setPropio, desde, hasta };
}

export type PeriodoElegido = ReturnType<typeof usePeriodoFicha>;
