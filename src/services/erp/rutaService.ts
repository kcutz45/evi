/**
 * rutaService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: «Realizar una compra» y la revisión al llegar: guardar las dos y
 *            leer quién compró, quién revisó y cuánto se ha pagado.
 *
 * POR QUÉ EXISTE: Única capa que habla con las funciones de 60_compra_en_ruta.sql. Si
 *            la base aún no las tiene, el seguimiento es null y la app sigue igual.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, zod
 * USADO EN:   services/erp/pedidoService.ts, facturaService.ts, hooks/useRutaDisponible.ts,
 *             hooks/useRevisarEntrega.ts, components/erp/compras/comprar/FlujoRuta.tsx
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import type { EstadoPedido, SeguimientoPedido } from '@/types/pedidos';
import type { Json } from '@/types/supabaseErp';

// PostgREST: la función no existe todavía en la base.
const SIN_FUNCION = 'PGRST202';

const filas = z.array(z.object({
  pedido_id: z.string(), estado: z.enum(['borrador', 'confirmada', 'recibida_parcial', 'recibida', 'cerrada', 'anulada']), compra_id: z.string().nullable(), total: z.coerce.number(), pagado: z.coerce.number(),
  compro: z.string().nullable(), revisaron: z.string().nullable(),
  // Desde 61_faltantes_proveedor.sql.
  devuelto: z.coerce.number().default(0), resueltas: z.record(z.coerce.number()).optional(),
}));

// resueltas: por línea del pedido, lo que ya se resolvió sin llegar.
type Seguimientos = Map<string, SeguimientoPedido & { estado: EstadoPedido; resueltas: Record<string, number> }>;

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

// Por id de pedido; null = la base no tiene la compra en ruta.
export async function seguimientoPedidos(companyId: string): Promise<Seguimientos | null> {
  const { data, error } = await supabaseErp.rpc('purchase_order_tracking', { p_company: companyId });
  if (error?.code === SIN_FUNCION) return null;
  if (error) falla(error, 'No fue posible cargar los pedidos.');
  const leidas = filas.safeParse(data);
  if (!leidas.success) falla(leidas.error, 'No fue posible cargar los pedidos.');
  return new Map(leidas.data.map((f) => [f.pedido_id, {
    estado: f.estado, compro: f.compro, revisaron: f.revisaron,
    factura: f.compra_id ? { id: f.compra_id, total: f.total, pagado: f.pagado, devuelto: f.devuelto } : null,
    resuelveFaltantes: f.resueltas !== undefined, resueltas: f.resueltas ?? {},
  }]));
}

// El pedido (30) con su compra adentro. Devuelve el id de la compra.
export async function confirmarCompraEnRuta(companyId: string, clave: string, payload: Json): Promise<string> {
  const { data, error } = await supabaseErp.rpc('confirm_route_purchase', { p_company: companyId, p_key: clave, p_payload: payload });
  if (error) falla(error, 'No fue posible guardar la compra.');
  return data;
}

// p_payload como lo arma lib/revisarEntrega.ts.
export async function revisarPedido(companyId: string, clave: string, payload: Json): Promise<string> {
  const { data, error } = await supabaseErp.rpc('review_purchase_order', { p_company: companyId, p_key: clave, p_payload: payload });
  if (error) falla(error, 'No fue posible guardar la revisión.');
  return data;
}
