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
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { FORMAS_PAGO } from '@/lib/formasPago';
import { supabaseErp } from '@/lib/supabaseErp';
import { armarTicketDesdeDetalle, type DatosTicket80mm, type EmpresaTicket } from '@/lib/ticketImpresion';
import type { LugaresGuardados } from '@/lib/ticketAgrupado';
import type { FormaPago, PaymentAllocationRow, PaymentRow, SaleLineComponentRow, SaleLineRow, SaleRow } from '@/types/ventas';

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
  if (error) falla(error, 'No fue posible cargar los sabores del ticket.');
  return (data ?? []) as SaleLineComponentRow[];
}

async function leerNombresVariantes(variantIds: string[]): Promise<Map<string, string>> {
  const unicos = Array.from(new Set(variantIds));
  if (unicos.length === 0) return new Map();
  const { data, error } = await supabaseErp.from('product_variants').select('id, name').in('id', unicos);
  // Un ticket con «Sabor» en vez del nombre no sirve para reimprimir: mejor el error y reintentar.
  if (error) falla(error, 'No fue posible cargar los sabores del ticket.');
  return new Map((data ?? []).map((v) => [v.id, v.name]));
}

// Cierre a ciegas (35): el cajero no lee la tabla de pagos; los de un ticket
// los pide a la base de una venta a la vez.
const formaPago = z.string().refine((m): m is FormaPago => (FORMAS_PAGO as string[]).includes(m));
const pagosTicket = z.object({
  asignaciones: z.array(z.object({ id: z.string(), payment_id: z.string(), sale_id: z.string().nullable(), amount: z.coerce.number() })),
  pagos: z.array(z.object({
    id: z.string(), company_id: z.string(), method: formaPago, reference: z.string().nullable(),
    amount: z.coerce.number(), status: z.enum(['confirmado', 'anulado']),
  })),
});

async function leerPagosTicket(companyId: string, ventaId: string): Promise<{ asignaciones: PaymentAllocationRow[]; pagos: PaymentRow[] }> {
  const { data, error } = await supabaseErp.rpc('sale_ticket_payments', { p_company: companyId, p_sale: ventaId });
  if (error) falla(error, 'No fue posible cargar las formas de pago del ticket.');
  const r = pagosTicket.safeParse(data);
  if (!r.success) throw new Error('Los pagos del ticket llegaron incompletos. Vuelva a cargar.', { cause: r.error });
  return r.data;
}

// De qué bodega o tienda salió. Si no se puede leer, el ticket sale igual, sin ese dato.
async function leerLugares(companyId: string, ventaId: string): Promise<LugaresGuardados> {
  const [ubicaciones, movimientos] = await Promise.all([
    supabaseErp.from('locations').select('id, name, is_sellable, archived').eq('company_id', companyId).eq('kind', 'interna').order('pick_order'),
    supabaseErp.from('stock_moves').select('variant_id, from_location_id, quantity')
      .eq('company_id', companyId).eq('document_type', 'sale').eq('document_id', ventaId).order('id'),
  ]);
  const vende = (ubicaciones.data ?? []).filter((u) => u.is_sellable && !u.archived).length > 1;
  return {
    ubicaciones: vende ? (ubicaciones.data ?? []).map((u) => ({ id: u.id, nombre: u.name })) : [],
    salidas: (movimientos.data ?? []).map((m) => ({ varianteId: m.variant_id, ubicacionId: m.from_location_id, cantidad: Number(m.quantity) })),
  };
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
  if (errVenta) falla(errVenta, 'No fue posible cargar la venta.');
  if (!venta) throw new Error('La venta solicitada no existe o no pertenece a esta empresa.');

  const [resLineas, { asignaciones, pagos }, lugares] = await Promise.all([
    supabaseErp.from('sale_lines').select(COLS_LINEA).eq('sale_id', ventaId).order('line_no'),
    leerPagosTicket(companyId, ventaId),
    leerLugares(companyId, ventaId),
  ]);
  if (resLineas.error) falla(resLineas.error, 'No fue posible cargar las líneas del ticket.');

  const lineas = (resLineas.data ?? []) as SaleLineRow[];
  const componentes = await leerComponentes(lineas.map((l) => l.id));
  const idsVar = [
    ...componentes.map((c) => c.variant_id),
    ...lineas.map((l) => l.variant_id).filter((id): id is string => Boolean(id)),
  ];
  const nombresVariantes = await leerNombresVariantes(idsVar);

  return armarTicketDesdeDetalle({
    empresa,
    venta: venta as SaleRow,
    lineas,
    componentes,
    nombresVariantes,
    asignaciones,
    pagos,
    lugares,
  });
}
