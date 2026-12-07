/**
 * historialCajaService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Consultas de solo lectura para el registro histórico de
 *            ventas/tickets y el historial de arqueos aprobados
 *            (`status = 'cuadrada'`) en /caja.
 *
 * POR QUÉ EXISTE: Permite auditar cierres conciliados, ver conteos por
 *            denominación, movimientos de efectivo y reimprimir o
 *            revisar ventas sin exponer turnos abiertos (cierre a ciegas).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/constants.ts,
 *             types/historialCaja.ts, types/ventas.ts
 * USADO EN:   hooks/useHistorialVentas.ts, hooks/useHistorialTurnos.ts
 * ---------------------------------------------------------------
 */
import { LIMITE_HISTORIAL_TURNOS, LIMITE_HISTORIAL_VENTAS } from '@/lib/constants';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import type {
  CashCountRow, CashMovementRow, CashSessionRow, DetalleTurnoHistorial, TurnoAprobado, VentaHistorial,
} from '@/types/historialCaja';
import type { FormaPago, PaymentAllocationRow, SaleRow } from '@/types/ventas';

const COLS_VENTA =
  'id, company_id, number, status, customer_nit, customer_name, cash_session_id, business_date, subtotal, discount, total, amount_paid, payment_status, confirmed_at, created_at, voided_at, void_reason';
const COLS_TURNO =
  'id, company_id, register_id, status, opened_at, opening_amount, closed_at, expected_amount, counted_amount, difference, reviewed_at';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

async function cargarFormasPorVenta(companyId: string, saleIds: string[]): Promise<Map<string, FormaPago[]>> {
  if (saleIds.length === 0) return new Map();
  const asignaciones: PaymentAllocationRow[] = [];
  for (let i = 0; i < saleIds.length; i += 75) {
    const lote = saleIds.slice(i, i + 75);
    const { data, error } = await supabaseErp.from('payment_allocations').select('id, payment_id, sale_id, amount').in('sale_id', lote);
    // Sin esto el registro mostraría ventas sin forma de pago, como si no se hubieran cobrado.
    if (error) falla(error, 'No pudimos cargar las formas de pago de las ventas.');
    asignaciones.push(...((data ?? []) as PaymentAllocationRow[]));
  }
  const paymentIds = Array.from(new Set(asignaciones.map((a) => a.payment_id)));
  if (paymentIds.length === 0) return new Map();
  const metodoDe = new Map<string, FormaPago>();
  for (let i = 0; i < paymentIds.length; i += 75) {
    const lote = paymentIds.slice(i, i + 75);
    const { data, error } = await supabaseErp.from('payments').select('id, method').eq('company_id', companyId).in('id', lote);
    if (error) falla(error, 'No pudimos cargar las formas de pago de las ventas.');
    for (const p of (data ?? []) as { id: string; method: FormaPago }[]) metodoDe.set(p.id, p.method);
  }
  const porVenta = new Map<string, FormaPago[]>();
  for (const a of asignaciones) {
    const method = a.sale_id ? metodoDe.get(a.payment_id) : undefined;
    if (!a.sale_id || !method) continue;
    const prev = porVenta.get(a.sale_id) ?? [];
    if (!prev.includes(method)) porVenta.set(a.sale_id, [...prev, method]);
  }
  return porVenta;
}

function mapearVentas(filas: SaleRow[], formasPorVenta: Map<string, FormaPago[]>): VentaHistorial[] {
  return filas.map((s) => ({
    id: s.id,
    numero: s.number,
    estado: s.status === 'anulada' ? 'anulada' : 'confirmada',
    fechaNegocio: s.business_date,
    hora: s.confirmed_at ?? s.created_at,
    clienteNombre: s.customer_name,
    clienteNit: s.customer_nit,
    total: Number(s.total),
    descuento: Number(s.discount),
    formas: formasPorVenta.get(s.id) ?? [],
    cashSessionId: s.cash_session_id,
    motivoAnulacion: s.void_reason,
  }));
}

export async function listarVentasHistorial(companyId: string): Promise<VentaHistorial[]> {
  const { data, error } = await supabaseErp
    .from('sales')
    .select(COLS_VENTA)
    .eq('company_id', companyId)
    .in('status', ['confirmada', 'anulada'])
    .order('confirmed_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(LIMITE_HISTORIAL_VENTAS);
  if (error) falla(error, 'No pudimos cargar el registro de ventas.');
  const filas = (data ?? []) as SaleRow[];
  const formasPorVenta = await cargarFormasPorVenta(companyId, filas.map((f) => f.id));
  return mapearVentas(filas, formasPorVenta);
}

export async function listarTurnosAprobados(companyId: string): Promise<TurnoAprobado[]> {
  const { data, error } = await supabaseErp
    .from('cash_sessions')
    .select(COLS_TURNO)
    .eq('company_id', companyId)
    .eq('status', 'cuadrada')
    .order('reviewed_at', { ascending: false, nullsFirst: false })
    .order('closed_at', { ascending: false })
    .limit(LIMITE_HISTORIAL_TURNOS);
  if (error) falla(error, 'No pudimos cargar el historial de arqueos.');
  return ((data ?? []) as CashSessionRow[]).map((t) => ({
    id: t.id,
    abiertoEn: t.opened_at,
    cerradoEn: t.closed_at ?? t.opened_at,
    revisadoEn: t.reviewed_at ?? t.closed_at ?? t.opened_at,
    fondoInicial: Number(t.opening_amount),
    esperado: Number(t.expected_amount ?? 0),
    contado: Number(t.counted_amount ?? 0),
    diferencia: Number(t.difference ?? 0),
  }));
}

export async function cargarDetalleTurno(companyId: string, turno: TurnoAprobado): Promise<DetalleTurnoHistorial> {
  const [resConteos, resMovs, resVentas] = await Promise.all([
    supabaseErp.from('cash_counts').select('id, session_id, kind, denominations, total, counted_at')
      .eq('session_id', turno.id).order('counted_at', { ascending: true }),
    supabaseErp.from('cash_movements').select('id, company_id, session_id, kind, amount, reason, created_at')
      .eq('company_id', companyId).eq('session_id', turno.id).order('created_at', { ascending: true }),
    supabaseErp.from('sales').select(COLS_VENTA)
      .eq('company_id', companyId).eq('cash_session_id', turno.id).in('status', ['confirmada', 'anulada'])
      .order('confirmed_at', { ascending: false, nullsFirst: false }),
  ]);
  if (resConteos.error) falla(resConteos.error, 'No pudimos cargar los conteos del arqueo.');
  if (resMovs.error) falla(resMovs.error, 'No pudimos cargar los movimientos de efectivo del turno.');
  if (resVentas.error) falla(resVentas.error, 'No pudimos cargar las ventas del turno.');
  const filasVentas = (resVentas.data ?? []) as SaleRow[];
  const formasPorVenta = await cargarFormasPorVenta(companyId, filasVentas.map((v) => v.id));
  return {
    turno,
    conteos: ((resConteos.data ?? []) as CashCountRow[]).map((c) => ({
      id: c.id, tipo: c.kind, total: Number(c.total), contadoEn: c.counted_at, denominaciones: c.denominations ?? {},
    })),
    movimientos: ((resMovs.data ?? []) as CashMovementRow[]).map((m) => ({
      id: m.id, tipo: m.kind, monto: Number(m.amount), motivo: m.reason, creadoEn: m.created_at,
    })),
    ventas: mapearVentas(filasVentas, formasPorVenta),
  };
}
