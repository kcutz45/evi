/**
 * ticketService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Carga el detalle completo de una venta confirmada o anulada
 *            (líneas, componentes/sabores y pagos aplicados) para armar
 *            su ticket térmico de 80 mm al reimprimir desde /caja.
 *
 * POR QUÉ EXISTE: Separa las consultas a Supabase de los componentes de
 *            reimpresión (arquitectura EVI_SPEC §2.1: services → hooks
 *            → components).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/ticketImpresion.ts
 * USADO EN:   hooks/useTicketVenta.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import { armarTicketDesdeDetalle, type DatosTicket80mm, type EmpresaTicket } from '@/lib/ticketImpresion';
import type { PaymentAllocationRow, PaymentRow, SaleLineComponentRow, SaleLineRow, SaleRow } from '@/types/ventas';

const COLS_VENTA = 'id, company_id, number, status, customer_nit, customer_name, subtotal, discount, total, confirmed_at, created_at, void_reason';
const COLS_LINEA = 'id, sale_id, line_no, description, quantity, factor, unit_price, discount, line_total, variant_id';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

async function leerComponentes(lineIds: string[]): Promise<SaleLineComponentRow[]> {
  if (lineIds.length === 0) return [];
  const { data, error } = await supabaseErp
    .from('sale_line_components')
    .select('id, sale_line_id, variant_id, base_qty')
    .in('sale_line_id', lineIds);
  if (error) falla(error, 'No pudimos cargar los sabores del ticket.');
  return (data ?? []) as SaleLineComponentRow[];
}

async function leerNombresVariantes(variantIds: string[]): Promise<Map<string, string>> {
  const unicos = Array.from(new Set(variantIds));
  if (unicos.length === 0) return new Map();
  const { data, error } = await supabaseErp.from('product_variants').select('id, name').in('id', unicos);
  // Un ticket con «Sabor» en vez del nombre no sirve para reimprimir: mejor el error y reintentar.
  if (error) falla(error, 'No pudimos cargar los sabores del ticket.');
  return new Map((data ?? []).map((v) => [v.id, v.name]));
}

async function leerPagosDeAsignaciones(companyId: string, paymentIds: string[]): Promise<PaymentRow[]> {
  const unicos = Array.from(new Set(paymentIds));
  if (unicos.length === 0) return [];
  const { data, error } = await supabaseErp
    .from('payments')
    .select('id, company_id, method, reference, amount, status')
    .eq('company_id', companyId)
    .in('id', unicos);
  if (error) falla(error, 'No pudimos cargar las formas de pago del ticket.');
  return (data ?? []) as PaymentRow[];
}

export async function cargarTicketVenta(
  companyId: string,
  ventaId: string,
  empresa: EmpresaTicket,
): Promise<DatosTicket80mm> {
  const { data: venta, error: errVenta } = await supabaseErp
    .from('sales')
    .select(COLS_VENTA)
    .eq('company_id', companyId)
    .eq('id', ventaId)
    .maybeSingle();
  if (errVenta) falla(errVenta, 'No pudimos cargar la venta.');
  if (!venta) throw new Error('La venta solicitada no existe o no pertenece a esta empresa.');

  const [resLineas, resAsig] = await Promise.all([
    supabaseErp.from('sale_lines').select(COLS_LINEA).eq('sale_id', ventaId).order('line_no'),
    supabaseErp.from('payment_allocations').select('id, payment_id, sale_id, amount').eq('sale_id', ventaId),
  ]);
  if (resLineas.error) falla(resLineas.error, 'No pudimos cargar las líneas del ticket.');
  if (resAsig.error) falla(resAsig.error, 'No pudimos cargar los pagos de la venta.');

  const lineas = (resLineas.data ?? []) as SaleLineRow[];
  const asignaciones = (resAsig.data ?? []) as PaymentAllocationRow[];
  const componentes = await leerComponentes(lineas.map((l) => l.id));
  const idsVar = [
    ...componentes.map((c) => c.variant_id),
    ...lineas.map((l) => l.variant_id).filter((id): id is string => Boolean(id)),
  ];
  const [nombresVariantes, pagos] = await Promise.all([
    leerNombresVariantes(idsVar),
    leerPagosDeAsignaciones(companyId, asignaciones.map((a) => a.payment_id)),
  ]);

  return armarTicketDesdeDetalle({
    empresa,
    venta: venta as SaleRow,
    lineas,
    componentes,
    nombresVariantes,
    asignaciones,
    pagos,
  });
}
