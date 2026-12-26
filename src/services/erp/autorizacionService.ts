/**
 * autorizacionService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pedir, listar y decidir autorizaciones (fiar de más,
 *            descuentos y lo demás que pasa del límite de un rol).
 *
 * POR QUÉ EXISTE: Única capa que llama a request_approval y
 *            decide_approval (11) y a list_approvals (38). La base
 *            decide quién puede aprobar qué.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/fiadoEsquemas.ts,
 *             types/clientes.ts, types/supabaseErp.ts
 * USADO EN:   hooks/useAutorizaciones.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { autorizacionesSchema } from '@/lib/fiadoEsquemas';
import { supabaseErp } from '@/lib/supabaseErp';
import type { ListaAutorizaciones } from '@/types/clientes';
import type { Json } from '@/types/supabaseErp';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

export async function listarAutorizaciones(companyId: string): Promise<ListaAutorizaciones> {
  const { data, error } = await supabaseErp.rpc('list_approvals', { p_company: companyId });
  if (error) falla(error, 'No fue posible cargar las autorizaciones.');
  const r = autorizacionesSchema.safeParse(data);
  if (!r.success) throw new Error('Las autorizaciones llegaron incompletas. Vuelva a cargar.', { cause: r.error });
  return r.data;
}

export async function decidirAutorizacion(id: string, aprobar: boolean, nota: string): Promise<void> {
  const { error } = await supabaseErp.rpc('decide_approval', { p_id: id, p_approve: aprobar, ...(nota ? { p_note: nota } : {}) });
  if (error) falla(error, 'No fue posible guardar la decisión.');
}

export interface PedidoAutorizacion {
  companyId: string;
  tipo: 'credito' | 'descuento' | 'bajo_costo';
  documento: 'sale';
  // La clave de intento de la venta: la autorización sirve solo para ella.
  documentoId: string;
  // El contenido de la venta tal cual se va a confirmar (sin approvals).
  contenido: Json;
  monto: number;
  motivo: string | null;
}

export async function pedirAutorizacion(p: PedidoAutorizacion): Promise<string> {
  const { data, error } = await supabaseErp.rpc('request_approval', {
    p_company: p.companyId, p_kind: p.tipo, p_document_type: p.documento, p_document_id: p.documentoId,
    p_payload: p.contenido, p_amount: p.monto, ...(p.motivo ? { p_reason: p.motivo } : {}),
  });
  if (error) falla(error, 'No fue posible pedir la autorización.');
  return data;
}
