/**
 * pedidoService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pedidos a proveedores: listar los recientes con sus líneas,
 *            hacer uno nuevo (PE-000001) y cerrar lo que ya no va a
 *            llegar.
 *
 * POR QUÉ EXISTE: Única capa que habla con purchase_orders,
 *            purchase_order_lines, confirm_purchase_order y
 *            close_purchase_order (30_pedidos.sql). El estado del pedido
 *            lo cambia la base al recibir o anular entregas.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/constants.ts
 * USADO EN:   hooks/usePedidos.ts, hooks/usePedidoNuevo.ts,
 *             app/(erp)/compras/recibir/page.tsx (vía usePedidos.ts)
 * ---------------------------------------------------------------
 */
import { PEDIDOS_RECIENTES } from '@/lib/constants';
import { hoyGT } from '@/lib/dates';
import { mensajeErp } from '@/lib/erpErrores';
import { factorGuardado } from '@/lib/recepcion';
import { supabaseErp } from '@/lib/supabaseErp';
import type { Pedido, PurchaseOrderLineRow, PurchaseOrderRow } from '@/types/pedidos';
import type { Json } from '@/types/supabaseErp';
import type { AcuerdoPedido } from '@/types/pedidoArmado';
import { costosDePedidos, type CostoRenglon } from './costosService';
import { acuerdosDePedidos } from './pedidoArmadoService';
import { seguimientoPedidos } from './rutaService';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

// El nombre del proveedor lo pone el hook (ya tiene la lista).
type Seguimiento = Pedido['seguimiento'] & { resueltas: Record<string, number> };

const DECIMALES_COSTO = 10_000;
// 0 si la persona no ve costos.
const costoDe = (c: CostoRenglon | undefined, general: boolean) =>
  (c ? Math.round(c.costo * factorGuardado(general, c.comoPagado) * DECIMALES_COSTO) / DECIMALES_COSTO : 0);

const aPedido = (o: PurchaseOrderRow, lineas: PurchaseOrderLineRow[], general: boolean, costos: Map<string, CostoRenglon>, seguimiento: Seguimiento | null, acuerdo: AcuerdoPedido | null): Pedido => ({
  id: o.id, numero: o.number ?? '', proveedorId: o.supplier_id, proveedor: '',
  estado: o.status, llega: o.expected_date ?? hoyGT(new Date(o.created_at)), creado: o.created_at, notas: o.notes,
  motivoCierre: o.close_reason, seguimiento, acuerdo,
  lineas: lineas.filter((l) => l.order_id === o.id).map((l) => ({
    id: l.id, presentacionId: l.presentation_id, variantId: l.variant_id,
    cantidad: Number(l.quantity), recibido: Number(l.qty_received), resuelto: seguimiento?.resueltas[l.id] ?? 0, 
    costo: costoDe(costos.get(l.id), general),
    bonificacion: l.is_bonus, de: l.bonus_of,
  })),
});

// Un solo texto literal: supabase-js deduce el tipo de la fila a partir de él.
const COLUMNAS_PEDIDO = 'id, company_id, supplier_id, number, status, expected_date, notes, created_at, closed_at, close_reason';

async function conLineas(companyId: string, pedidos: PurchaseOrderRow[]): Promise<Pedido[]> {
  if (pedidos.length === 0) return [];
  const ids = pedidos.map((o) => o.id);
  const [lineas, seguimientos, acuerdos, proveedores, costos] = await Promise.all([
    supabaseErp.from('purchase_order_lines')
      .select('id, order_id, presentation_id, variant_id, quantity, qty_received, is_bonus, bonus_of')
      .in('order_id', ids),
    seguimientoPedidos(companyId),
    acuerdosDePedidos(companyId),
    supabaseErp.from('suppliers').select('id, tax_regime').eq('company_id', companyId).in('id', Array.from(new Set(pedidos.map((o) => o.supplier_id)))),
    costosDePedidos(companyId, ids),
  ]);
  if (lineas.error ?? proveedores.error) falla(lineas.error ?? proveedores.error, 'No fue posible cargar los pedidos.');
  const generales = new Set((proveedores.data ?? []).filter((p) => p.tax_regime === 'general').map((p) => p.id));
  const acuerdoDe = new Map(acuerdos.map((a) => [a.pedidoId, a]));
  return pedidos.map((o) => aPedido(o, lineas.data ?? [], generales.has(o.supplier_id), costos, seguimientos?.get(o.id) ?? null, acuerdoDe.get(o.id) ?? null));
}

// Los más nuevos primero; los borradores no se usan en la tienda.
export async function listarPedidos(companyId: string): Promise<Pedido[]> {
  const { data, error } = await supabaseErp.from('purchase_orders').select(COLUMNAS_PEDIDO)
    .eq('company_id', companyId).neq('status', 'borrador')
    .order('created_at', { ascending: false }).limit(PEDIDOS_RECIENTES);
  if (error) falla(error, 'No fue posible cargar los pedidos.');
  return conLineas(companyId, data ?? []);
}

// Para recibirlo; null si no existe en esta empresa.
export async function obtenerPedido(companyId: string, pedidoId: string): Promise<Pedido | null> {
  const { data, error } = await supabaseErp.from('purchase_orders').select(COLUMNAS_PEDIDO)
    .eq('company_id', companyId).eq('id', pedidoId).maybeSingle();
  if (error) falla(error, 'No fue posible cargar el pedido.');
  return data ? (await conLineas(companyId, [data]))[0] ?? null : null;
}

// p_payload como lo espera 30_pedidos.sql. Devuelve el id.
export async function confirmarPedido(companyId: string, clave: string, payload: Json): Promise<string> {
  const { data, error } = await supabaseErp.rpc('confirm_purchase_order', { p_company: companyId, p_key: clave, p_payload: payload });
  if (error) falla(error, 'No fue posible guardar el pedido.');
  return data;
}

// Devuelve el estado con que quedó: 'cerrada' (llegó algo) o 'anulada' (nada).
export async function cerrarPedido(companyId: string, pedidoId: string, motivo: string): Promise<string> {
  const { data, error } = await supabaseErp.rpc('close_purchase_order', { p_company: companyId, p_order: pedidoId, p_reason: motivo });
  if (error) falla(error, 'No fue posible cerrar el pedido.');
  return data;
}
