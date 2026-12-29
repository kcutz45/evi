/**
 * cajaService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La caja del punto de venta: ver su estado y turno, abrirla
 *            con el fondo contado, sacar o meter efectivo, cerrarla a
 *            ciegas y cuadrarla.
 *
 * POR QUÉ EXISTE: Única capa que habla con cash_session_summary y
 *            review_cash_session (31_punto_venta.sql), y con
 *            open_cash_session, register_cash_movement y
 *            close_cash_session (10_rpc_ventas_caja.sql).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/ventaSchemas.ts,
 *             types/ventas.ts
 * USADO EN:   hooks de caja (fase 4, partes B y E)
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import {
  cierreCajaSchema, resumenCajaSchema, type CierreCaja, type ResumenCaja,
} from '@/lib/ventaSchemas';
import type { Conteo, MovimientoCajaPayload } from '@/types/ventas';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

// Nunca trae el efectivo esperado del turno abierto (cierre a ciegas).
export async function cargarResumenCaja(companyId: string): Promise<ResumenCaja> {
  const { data, error } = await supabaseErp.rpc('cash_session_summary', { p_company: companyId });
  if (error) falla(error, 'No fue posible cargar la caja.');
  const r = resumenCajaSchema.safeParse(data);
  if (!r.success) throw new Error('La caja llegó incompleta. Vuelva a intentar.', { cause: r.error });
  return r.data;
}

// El fondo es la suma del conteo; la base la vuelve a calcular. Devuelve el turno.
export async function abrirCaja(companyId: string, cajaId: string, conteo: Conteo): Promise<string> {
  const { data, error } = await supabaseErp.rpc('open_cash_session', {
    p_company: companyId, p_register: cajaId, p_denominations: conteo,
  });
  if (error) falla(error, 'No fue posible abrir la caja.');
  return data;
}

// Retiro a bóveda, pago chico o cambio que se mete: siempre con motivo.
export async function registrarMovimientoCaja(
  companyId: string, clave: string, movimiento: MovimientoCajaPayload,
): Promise<string> {
  const { data, error } = await supabaseErp.rpc('register_cash_movement', {
    p_company: companyId, p_key: clave, p_payload: movimiento,
  });
  if (error) falla(error, 'No fue posible guardar el movimiento de efectivo.');
  return data;
}

// La base guarda el conteo y recién entonces dice lo esperado y la diferencia.
export async function cerrarCaja(companyId: string, turnoId: string, conteo: Conteo): Promise<CierreCaja> {
  const { data, error } = await supabaseErp.rpc('close_cash_session', {
    p_company: companyId, p_session: turnoId, p_denominations: conteo,
  });
  if (error) falla(error, 'No fue posible cerrar la caja. Su conteo sigue aquí.');
  const r = cierreCajaSchema.safeParse(data);
  if (!r.success) throw new Error('La caja se cerró, pero el resultado llegó incompleto. Vuelva a cargar.', { cause: r.error });
  return r.data;
}

// Lleva la diferencia (faltante o sobrante) al libro y deja el turno cuadrado.
export async function cuadrarCaja(companyId: string, turnoId: string): Promise<void> {
  const { error } = await supabaseErp.rpc('review_cash_session', { p_company: companyId, p_session: turnoId });
  if (error) falla(error, 'No fue posible conciliar la caja.');
}
