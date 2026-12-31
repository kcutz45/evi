/**
 * costoVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Preparar un renglón del ticket para preguntarle a la base si
 *            queda por debajo del costo.
 *
 * POR QUÉ EXISTE: Quien vende no siempre ve costos (dueño, 31-dic-2026): la
 *            base responde sí o no (lines_below_cost, 73_ver_costos.sql).
 *
 * DEPENDE DE: lib/lineasMadre.ts, services/erp/costosService.ts (tipo)
 * USADO EN:   hooks/useCostosVenta.ts
 * ---------------------------------------------------------------
 */
import { CENTAVOS } from '@/lib/constants';
import type { LineaCobro } from '@/lib/lineasMadre';
import type { RenglonRevisado } from '@/services/erp/costosService';

// Mismo monto y mismas unidades = misma respuesta: no se vuelve a preguntar por la posición.
export const claveCosto = (l: LineaCobro): string =>
  `${l.centavos}|${Object.entries(l.sabores).map(([v, n]) => `${v}:${n}`).sort().join(',')}`;

export const aRenglonRevisado = (l: LineaCobro): RenglonRevisado => ({ total: l.centavos / CENTAVOS, items: l.sabores });
