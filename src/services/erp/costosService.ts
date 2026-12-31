/**
 * costosService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pedir a la base los costos que solo entrega a quien puede verlos.
 *
 * POR QUÉ EXISTE: Movimientos, pedidos y ventas los leen personas que no ven costos: el
 *            costo va aparte (73_ver_costos.sql).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, zod
 * USADO EN:   services/erp/kardexService.ts, pedidoService.ts, reporteService.ts,
 *             hooks/useCostosVenta.ts, useHistorialProducto.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';

function falla(error: unknown): never {
  throw new Error(mensajeErp(error, 'No fue posible cargar los costos.'), { cause: error });
}

const movimiento = z.array(z.object({ id: z.coerce.number(), unit_cost: z.coerce.number() }));
const renglonPedido = z.array(z.object({ id: z.string(), unit_cost: z.coerce.number(), cost_as_paid: z.boolean() }));
const renglonVenta = z.array(z.object({ id: z.string(), unit_cost: z.coerce.number() }));
const mes = z.array(z.object({ month: z.string(), bought: z.coerce.number(), sold: z.coerce.number() }));

export interface CostoRenglon { costo: number; comoPagado: boolean }
export interface MesProducto { mes: string; comprado: number; vendido: number }
export interface RenglonRevisado { total: number; items: Record<string, number> }

// Vacío si la persona no ve costos.
export async function costosDeMovimientos(companyId: string, ids: number[]): Promise<Map<number, number>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await supabaseErp.rpc('move_costs', { p_company: companyId, p_moves: ids });
  if (error) falla(error);
  return new Map(movimiento.parse(data ?? []).map((m) => [m.id, m.unit_cost]));
}

export async function costosDePedidos(companyId: string, pedidos: string[]): Promise<Map<string, CostoRenglon>> {
  const { data, error } = await supabaseErp.rpc('order_line_costs', { p_company: companyId, p_orders: pedidos });
  if (error) falla(error);
  return new Map(renglonPedido.parse(data ?? []).map((l) => [l.id, { costo: l.unit_cost, comoPagado: l.cost_as_paid }]));
}

export async function costosDeRenglonesVenta(companyId: string, ids: string[]): Promise<Map<string, number>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await supabaseErp.rpc('sale_line_costs', { p_company: companyId, p_lines: ids });
  if (error) falla(error);
  return new Map(renglonVenta.parse(data ?? []).map((l) => [l.id, l.unit_cost]));
}

// Sí o no por renglón, en el mismo orden; nunca dice cuánto cuesta.
export async function quedanBajoCosto(companyId: string, renglones: RenglonRevisado[]): Promise<boolean[]> {
  if (renglones.length === 0) return [];
  const { data, error } = await supabaseErp.rpc('lines_below_cost', { p_company: companyId, p_lines: renglones.map((r) => ({ total: r.total, items: r.items })) });
  if (error) falla(error);
  return z.array(z.boolean()).parse(data ?? []);
}

// Del mes más nuevo al más viejo; solo los meses con movimiento.
export async function lineaDeTiempo(companyId: string, variantes: string[]): Promise<MesProducto[]> {
  const { data, error } = await supabaseErp.rpc('product_timeline', { p_company: companyId, p_variants: variantes });
  if (error) falla(error);
  return mes.parse(data ?? []).map((m) => ({ mes: m.month, comprado: m.bought, vendido: m.sold }));
}
