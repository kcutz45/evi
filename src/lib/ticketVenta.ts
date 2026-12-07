/**
 * ticketVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El vuelto del cobro en efectivo, en centavos.
 *
 * POR QUÉ EXISTE: Restar en decimales deja colas (0.1 + 0.2); en
 *            centavos enteros el vuelto siempre cuadra. Las cuentas del
 *            ticket viven en lib/ticketMadre.ts y lib/lineasMadre.ts.
 *
 * USADO EN:   components/erp/vender/HojaCobro.tsx
 * ---------------------------------------------------------------
 */
const CENTAVOS = 100;

// null si lo recibido no alcanza.
export function vueltoDe(recibido: number, total: number): number | null {
  const c = Math.round(recibido * CENTAVOS) - Math.round(total * CENTAVOS);
  return c < 0 ? null : c / CENTAVOS;
}

const BILLETES_GT = [5, 10, 20, 50, 100, 200] as const;

// Sugerencias de efectivo por encima del total (incluye billetes chicos y montos > Q200).
export function billetesRapidos(total: number): number[] {
  if (total <= 0) return [];
  const opciones = new Set<number>();
  for (const b of BILLETES_GT) if (b > total) opciones.add(b);
  for (const paso of [10, 50, 100, 200]) {
    const siguiente = Math.ceil(total / paso) * paso;
    if (siguiente > total) opciones.add(siguiente);
  }
  return [...opciones].sort((a, b) => a - b).slice(0, 4);
}
