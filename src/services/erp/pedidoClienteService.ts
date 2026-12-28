/**
 * pedidoClienteService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pedidos de clientes (tomar, anticipo, cambiar fecha, entregar y
 *            cancelar) y ventas por recaudar (lista y cobro).
 *
 * POR QUÉ EXISTE: Única capa que llama a las RPC de 58_pedidos_por_recaudar.sql. Las
 *            reglas viven en la base; aquí se envía y se valida lo que vuelve.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/pedidosCliente.ts
 * USADO EN:   hooks/usePedidosCliente.ts, hooks/usePorRecaudar.ts,
 *            hooks/useCobroVenta.ts, hooks/useEntregaPedido.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { aDinero, pedidosSchema, porRecaudarSchema } from '@/lib/pedidosCliente';
import { supabaseErp } from '@/lib/supabaseErp';
import type { NuevoAbono } from '@/types/clientes';
import type { EntregaPayload, PedidoCliente, PedidoClientePayload, PorRecaudar } from '@/types/pedidosCliente';

type Dinero = Omit<NuevoAbono, 'clienteId'>;

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

const INCOMPLETO = 'Los datos llegaron incompletos. Vuelva a cargar.';

export async function listarPedidosCliente(companyId: string, abiertos: boolean): Promise<PedidoCliente[]> {
  const { data, error } = await supabaseErp.rpc('sale_orders_list', { p_company: companyId, p_open: abiertos });
  if (error) falla(error, 'No fue posible cargar los pedidos.');
  const r = pedidosSchema.safeParse(data);
  if (!r.success) throw new Error(INCOMPLETO, { cause: r.error });
  return r.data;
}

// clave: la misma en cada reintento; así un doble toque no aparta dos veces.
export async function tomarPedido(companyId: string, clave: string, pedido: PedidoClientePayload): Promise<string> {
  const { data, error } = await supabaseErp.rpc('create_sale_order', { p_company: companyId, p_key: clave, p_payload: pedido });
  if (error?.message.startsWith('CLAVE_REUTILIZADA')) {
    throw new Error('Este ticket ya se guardó. Revise Pedidos y el Registro de ventas antes de guardarlo otra vez.', { cause: error });
  }
  if (error) falla(error, 'No fue posible guardar el pedido. Su ticket sigue aquí.');
  return data;
}

export async function numeroDePedido(companyId: string, id: string): Promise<string | null> {
  const { data, error } = await supabaseErp.from('sale_orders').select('number').eq('company_id', companyId).eq('id', id).maybeSingle();
  return error ? null : data?.number ?? null;
}

export async function recibirAnticipo(companyId: string, clave: string, pedidoId: string, d: Dinero): Promise<string> {
  const { data, error } = await supabaseErp.rpc('add_sale_order_deposit', {
    p_company: companyId, p_key: clave, p_payload: { order_id: pedidoId, ...aDinero(d) },
  });
  if (error) falla(error, 'No fue posible guardar el anticipo.');
  return data;
}

export async function cambiarPedido(companyId: string, pedidoId: string, entrega: string, nota: string): Promise<void> {
  const { error } = await supabaseErp.rpc('update_sale_order', { p_company: companyId, p_order: pedidoId, p_delivery_date: entrega, p_note: nota });
  if (error) falla(error, 'No fue posible cambiar el pedido.');
}

export async function entregarPedido(companyId: string, clave: string, entrega: EntregaPayload): Promise<string> {
  const { data, error } = await supabaseErp.rpc('deliver_sale_order', { p_company: companyId, p_key: clave, p_payload: entrega });
  if (error) falla(error, 'No fue posible entregar el pedido.');
  return data;
}

// devolucion: cómo se regresa el anticipo; null si no hubo. El monto lo pone la base.
export async function cancelarPedido(companyId: string, pedidoId: string, motivo: string, devolucion: Dinero | null): Promise<void> {
  const { error } = await supabaseErp.rpc('cancel_sale_order', {
    p_company: companyId, p_order: pedidoId, p_reason: motivo, ...(devolucion ? { p_refund: aDinero(devolucion) } : {}),
  });
  if (error) falla(error, 'No fue posible cancelar el pedido.');
}

export async function listarPorRecaudar(companyId: string): Promise<PorRecaudar[]> {
  const { data, error } = await supabaseErp.rpc('pending_collections', { p_company: companyId });
  if (error) falla(error, 'No fue posible cargar lo que falta recaudar.');
  const r = porRecaudarSchema.safeParse(data);
  if (!r.success) throw new Error(INCOMPLETO, { cause: r.error });
  return r.data;
}

export async function cobrarPorRecaudar(companyId: string, clave: string, ventaId: string, d: Dinero): Promise<string> {
  const { data, error } = await supabaseErp.rpc('collect_sale', {
    p_company: companyId, p_key: clave, p_payload: { sale_id: ventaId, ...aDinero(d) },
  });
  if (error) falla(error, 'No fue posible guardar el cobro.');
  return data;
}

// ¿Le dieron este permiso además de su rol? Solo decide qué se muestra; la base valida igual.
export async function tienePermisoExtra(companyId: string, permiso: string): Promise<boolean> {
  const { data, error } = await supabaseErp.from('member_permission_grants').select('permission_code')
    .eq('company_id', companyId).eq('permission_code', permiso).eq('active', true).limit(1);
  return !error && data.length > 0;
}
