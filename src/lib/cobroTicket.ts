/**
 * cobroTicket.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El total del ticket (productos sueltos + combos), si se
 *            puede cobrar y la venta que se manda a confirm_sale.
 *
 * POR QUÉ EXISTE: Los sueltos (lib/lineasMadre.ts) y los combos
 *            (lib/ticketCombo.ts) se calculan distinto pero se cobran
 *            juntos. Aquí se suman, siempre en centavos, y cada línea va
 *            como la base la va a cobrar (las del combo con su
 *            promotion_id y si son pagadas o regalo).
 *
 * DEPENDE DE: lib/lineasMadre.ts, lib/ticketCombo.ts, types/ventas.ts
 * USADO EN:   hooks/useTicketMadre.ts, hooks/useCobroVenta.ts
 * ---------------------------------------------------------------
 */
import { CENTAVOS } from '@/lib/constants';
import { todasLasLineas } from '@/lib/lineasMadre';
import { lineasDeCombos, type LineaCombo } from '@/lib/ticketCombo';
import type { Ticket } from '@/lib/ticketMadre';
import type { ComponenteVentaPayload, LineaVentaPayload, PagoVentaPayload, VentaPayload } from '@/types/ventas';

type Componentes = Record<string, Record<string, number>>;

const aComponentes = (c: Componentes): ComponenteVentaPayload[] =>
  Object.entries(c).flatMap(([variant_id, porUb]) =>
    Object.entries(porUb).filter(([, n]) => n > 0).map(([location_id, base_qty]) => ({ variant_id, location_id, base_qty })));

function sueltas(t: Ticket): LineaVentaPayload[] {
  return todasLasLineas(t).map((l) => ({
    presentation_id: l.presentacion.id, quantity: l.cantidad, unit_price: l.precio ?? 0,
    entry_mode: l.primera.modo, components: aComponentes(l.componentes),
    ...(l.varianteId ? { variant_id: l.varianteId } : {}),
    ...(l.trato ? { unit_mode: l.trato } : {}),
    ...(l.primera.codigo ? { scanned_code: l.primera.codigo } : {}),
  }));
}

const deCombo = (promotionId: string, l: LineaCombo): LineaVentaPayload => ({
  presentation_id: l.presentacion.id, quantity: l.cantidad, unit_price: l.precio ?? 0, entry_mode: 'busqueda',
  components: aComponentes(l.componentes), promotion_id: promotionId, combo_role: l.rol,
  ...(l.varianteId ? { variant_id: l.varianteId } : {}),
});

const combos = (t: Ticket) => lineasDeCombos(t).flatMap((g) => g.lineas.map((l) => deCombo(g.instancia.combo.id, l)));

export function centavosDe(t: Ticket): number {
  return todasLasLineas(t).reduce((a, l) => a + l.centavos, 0) + lineasDeCombos(t).reduce((a, g) => a + g.centavos, 0);
}

export const totalDe = (t: Ticket) => centavosDe(t) / CENTAVOS;

const sinPrecio = (t: Ticket) =>
  todasLasLineas(t).some((l) => l.precio === null) || lineasDeCombos(t).some((g) => g.lineas.some((l) => l.precio === null));

export const puedeCobrarTicket = (t: Ticket) => t.piezas.length > 0 && !sinPrecio(t);

// Arma el payload para confirm_sale con cualquier combinación de pagos y cliente opcional.
export function armarVenta(
  turnoId: string,
  t: Ticket,
  pagos: PagoVentaPayload[],
  clienteId?: string | null,
  listaPrecioId?: string | null,
): VentaPayload {
  const total = totalDe(t);
  return {
    cash_session_id: turnoId,
    expected_total: total,
    lines: [...sueltas(t), ...combos(t)],
    payments: total > 0 ? pagos : [],
    ...(clienteId ? { customer_id: clienteId } : {}),
    ...(listaPrecioId ? { price_list_id: listaPrecioId } : {}),
  };
}

// Atajo para cobro solo en efectivo (el vuelto no se registra como pago).
export function ventaEnEfectivo(turnoId: string, t: Ticket): VentaPayload {
  const total = totalDe(t);
  return armarVenta(turnoId, t, total > 0 ? [{ method: 'efectivo', amount: total }] : []);
}
