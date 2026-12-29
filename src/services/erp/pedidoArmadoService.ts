/**
 * pedidoArmadoService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Guarda, lee, descarta y envía el pedido que se arma por partes, y lee lo acordado en cada pedido.
 *
 * POR QUÉ EXISTE: El pedido con visitador vive en 63_pedido_visitador.sql; sin él la app sigue como antes.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, types/pedidoArmado.ts
 * USADO EN:   hooks/usePedidoArmado.ts, pedidoService.ts, calendarioService.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import type { AcuerdoGuardado, PedidoArmado } from '@/types/pedidoArmado';
import type { Json } from '@/types/supabaseErp';

// PostgREST: la función no existe todavía en la base.
const SIN_FUNCION = 'PGRST202';

const bonificacion = z.object({
  clave: z.string(), productoId: z.string(), presentacionId: z.string(), varianteId: z.string().optional(),
  cantidad: z.string(), lote: z.string(), vence: z.string(),
});
const armados = z.array(z.object({
  id: z.string(), version: z.number(), proveedor_id: z.string(), proveedor: z.string(),
  visitador_id: z.string().nullable(), visitador: z.string().nullable(), llega: z.string().nullable(), paga: z.string().nullable(),
  notas: z.string().nullable(), cambiado: z.string(), por: z.string().nullable(),
  lineas: z.array(bonificacion.extend({ costo: z.string(), costoAuto: z.boolean(), bonificaciones: z.array(bonificacion) })),
}).transform((f): PedidoArmado => ({
  id: f.id, version: f.version, proveedorId: f.proveedor_id, proveedor: f.proveedor, visitadorId: f.visitador_id, visitador: f.visitador,
  llega: f.llega, paga: f.paga, notas: f.notas ?? '', lineas: f.lineas, cambiado: f.cambiado, por: f.por,
})));

const acuerdos = z.array(z.object({
  pedido_id: z.string(), visitador: z.string().nullable(), telefono: z.string().nullable(), paga: z.string().nullable(), entregas: z.array(z.string()),
}).transform((f): AcuerdoGuardado => ({ pedidoId: f.pedido_id, visitador: f.visitador, telefono: f.telefono, paga: f.paga, entregas: f.entregas })));

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

// null = la base todavía no lo tiene.
export async function listarArmados(companyId: string): Promise<PedidoArmado[] | null> {
  const { data, error } = await supabaseErp.rpc('order_drafts', { p_company: companyId });
  if (error?.code === SIN_FUNCION) return null;
  if (error) falla(error, 'No fue posible cargar los pedidos sin enviar.');
  const leidos = armados.safeParse(data);
  if (!leidos.success) falla(leidos.error, 'No fue posible cargar los pedidos sin enviar.');
  return leidos.data;
}

// p_payload como lo arma lib/pedidoArmado.ts.
export async function guardarArmado(companyId: string, payload: Json): Promise<void> {
  const { error } = await supabaseErp.rpc('save_order_draft', { p_company: companyId, p_payload: payload });
  if (error) falla(error, 'No fue posible guardar el pedido.');
}

export async function descartarArmado(companyId: string, id: string): Promise<void> {
  const { error } = await supabaseErp.rpc('discard_order_draft', { p_company: companyId, p_draft: id });
  if (error) falla(error, 'No fue posible descartar el pedido.');
}

// El pedido de siempre con lo acordado. Devuelve su id.
export async function enviarArmado(companyId: string, clave: string, payload: Json): Promise<string> {
  const { data, error } = await supabaseErp.rpc('send_purchase_order', { p_company: companyId, p_key: clave, p_payload: payload });
  if (error) falla(error, 'No fue posible guardar el pedido.');
  return data;
}

// Lo acordado es un dato de más: si no se puede leer, el pedido se ve sin él.
export async function acuerdosDePedidos(companyId: string): Promise<AcuerdoGuardado[]> {
  const { data, error } = await supabaseErp.rpc('order_agreements', { p_company: companyId });
  if (error) return [];
  const leidos = acuerdos.safeParse(data);
  return leidos.success ? leidos.data : [];
}
