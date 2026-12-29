/**
 * fondosService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pedir fondos para una cuenta, saber si ya respondieron y
 *            entregarlos desde otra cuenta.
 *
 * POR QUÉ EXISTE: Única capa que llama a request_funds y approve_funds
 *            (67_solicitar_fondos.sql). Rechazar va por decide_approval.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, services/erp/autorizacionService.ts
 * USADO EN:   hooks/useSolicitudFondos.ts, hooks/useAutorizaciones.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { montoTexto } from '@/lib/porPagar';
import { supabaseErp } from '@/lib/supabaseErp';
import type { EstadoAutorizacion } from '@/types/clientes';
import { listarAutorizaciones } from './autorizacionService';

export interface PedidoFondos {
  cuentaId: string;
  monto: number;
  motivo: string;
  proveedorId?: string;
}

// La misma clave en cada reintento: no se crean dos solicitudes. Devuelve su id.
export async function pedirFondos(companyId: string, clave: string, p: PedidoFondos): Promise<string> {
  const { data, error } = await supabaseErp.rpc('request_funds', {
    p_company: companyId, p_key: clave,
    p_payload: {
      money_account_id: p.cuentaId, amount: montoTexto(p.monto), reason: p.motivo,
      ...(p.proveedorId ? { supplier_id: p.proveedorId } : {}),
    },
  });
  if (error) throw new Error(mensajeErp(error, 'No fue posible solicitar los fondos.'), { cause: error });
  return data;
}

export async function estadoSolicitud(companyId: string, id: string): Promise<EstadoAutorizacion | null> {
  const { lista } = await listarAutorizaciones(companyId);
  return lista.find((a) => a.id === id)?.estado ?? null;
}

// Aprueba y traslada el dinero en un solo paso.
export async function entregarFondos(id: string, desdeCuentaId: string, nota: string): Promise<void> {
  const { error } = await supabaseErp.rpc('approve_funds', { p_id: id, p_from: desdeCuentaId, ...(nota ? { p_note: nota } : {}) });
  if (error) throw new Error(mensajeErp(error, 'No fue posible entregar los fondos.'), { cause: error });
}
