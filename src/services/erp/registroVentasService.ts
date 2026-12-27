/**
 * registroVentasService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Todas las ventas de un día, con lo cobrado por cada forma de
 *            pago y quién vendió.
 *
 * POR QUÉ EXISTE: El historial de Caja trae las últimas 150 y sin montos por
 *            forma de pago (cierre a ciegas). Esta pantalla es solo para
 *            quien ve reportes; la base lo vuelve a revisar (RLS, SQL 35).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/registroVentas.ts
 * USADO EN:   hooks/useRegistroVentas.ts
 * ---------------------------------------------------------------
 */
import { LOTE_FORMAS_PAGO } from '@/lib/constants';
import { mensajeErp } from '@/lib/erpErrores';
import type { PagoVenta, VentaRegistrada } from '@/lib/registroVentas';
import { supabaseErp } from '@/lib/supabaseErp';
import type { SaleRow } from '@/types/ventas';

// La base entrega como máximo mil filas por consulta.
const PAGINA = 1000;
const COLUMNAS = 'id, number, status, customer_nit, customer_name, cash_session_id, business_date, discount, total, amount_paid, confirmed_at, confirmed_by, created_at, void_reason';

function falla(error: unknown): never {
  throw new Error(mensajeErp(error, 'No fue posible cargar el registro de ventas.'), { cause: error });
}

type FilaVenta = Omit<SaleRow, 'company_id' | 'customer_id' | 'subtotal' | 'payment_status' | 'is_credit' | 'due_date' | 'voided_at'>;

async function ventasDelDia(companyId: string, dia: string, desde = 0): Promise<FilaVenta[]> {
  const { data, error } = await supabaseErp.from('sales').select(COLUMNAS)
    .eq('company_id', companyId).eq('business_date', dia).in('status', ['confirmada', 'anulada'])
    .order('confirmed_at', { ascending: false }).order('id').range(desde, desde + PAGINA - 1);
  if (error) falla(error);
  if (data.length < PAGINA) return data;
  return [...data, ...(await ventasDelDia(companyId, dia, desde + PAGINA))];
}

async function pagosDeLote(ventaIds: string[]): Promise<{ ventaId: string; pago: PagoVenta }[]> {
  const asignados = await supabaseErp.from('payment_allocations').select('payment_id, sale_id, amount').in('sale_id', ventaIds);
  if (asignados.error) falla(asignados.error);
  const ids = [...new Set(asignados.data.map((a) => a.payment_id))];
  if (ids.length === 0) return [];
  const pagos = await supabaseErp.from('payments').select('id, method').eq('status', 'confirmado').in('id', ids);
  if (pagos.error) falla(pagos.error);
  const forma = new Map(pagos.data.map((p) => [p.id, p.method]));
  return asignados.data.flatMap((a) => {
    const metodo = forma.get(a.payment_id);
    return metodo && a.sale_id ? [{ ventaId: a.sale_id, pago: { forma: metodo, monto: Number(a.amount) } }] : [];
  });
}

export async function cargarRegistroVentas(companyId: string, dia: string): Promise<VentaRegistrada[]> {
  const ventas = await ventasDelDia(companyId, dia);
  const lotes: string[][] = [];
  for (let i = 0; i < ventas.length; i += LOTE_FORMAS_PAGO) lotes.push(ventas.slice(i, i + LOTE_FORMAS_PAGO).map((v) => v.id));
  const porVenta = new Map<string, PagoVenta[]>();
  for (const { ventaId, pago } of (await Promise.all(lotes.map(pagosDeLote))).flat()) {
    porVenta.set(ventaId, [...(porVenta.get(ventaId) ?? []), pago]);
  }
  return ventas.map((v) => {
    const pagos = porVenta.get(v.id) ?? [];
    const anulada = v.status === 'anulada';
    return {
      id: v.id, numero: v.number, estado: anulada ? 'anulada' : 'confirmada', fechaNegocio: v.business_date,
      hora: v.confirmed_at ?? v.created_at, clienteNombre: v.customer_name, clienteNit: v.customer_nit,
      total: Number(v.total), descuento: Number(v.discount), formas: [...new Set(pagos.map((p) => p.forma))],
      cashSessionId: v.cash_session_id, motivoAnulacion: v.void_reason,
      pagos, saldo: anulada ? 0 : Number(v.total) - Number(v.amount_paid), vendioId: v.confirmed_by,
    };
  });
}
