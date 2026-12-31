/**
 * porPagarService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Hablar con la base para cuentas por pagar: a quién se le
 *            debe, el estado de cuenta de un proveedor, pagarle (con
 *            permiso del Dueño si pasa el límite) y anular un pago.
 *
 * POR QUÉ EXISTE: Única capa que llama a las RPC de 39_cuentas_por_pagar.sql.
 *            Las reglas (quién paga, reparto, turno de caja, límite) viven
 *            en la base; aquí solo se envía y se valida lo que vuelve.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/porPagarEsquemas.ts,
 *             types/porPagar.ts
 * USADO EN:   hooks/usePorPagar.ts, hooks/useCuentaProveedor.ts,
 *             hooks/usePagarProveedor.ts
 * ---------------------------------------------------------------
 */
import { CENTAVOS } from '@/lib/constants';
import { codigoErp, mensajeErp } from '@/lib/erpErrores';
import { montoTexto, PAGO_YA_REGISTRADO, SIN_PERMISO_POR_PAGAR, TURNO_CERRADO_AL_PAGAR } from '@/lib/porPagar';
import { deudasSchema, estadoCuentaProveedorSchema } from '@/lib/porPagarEsquemas';
import { supabaseErp } from '@/lib/supabaseErp';
import { numeroDocumento } from '@/lib/facturas';
import type { CreditoActivo, DeudaProveedor, EstadoCuentaProveedor, NuevoPagoProveedor } from '@/types/porPagar';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

// Al leer, SIN_PERMISO dice qué permiso falta (la pantalla lo muestra sin «Reintentar»).
function fallaLectura(error: unknown, texto: string): never {
  if (codigoErp(error) === 'SIN_PERMISO') throw new Error(SIN_PERMISO_POR_PAGAR, { cause: error });
  falla(error, texto);
}

// Al pagar, el turno que se cerró a medio pago no es «abrí la caja antes de vender».
function fallaPago(error: unknown, texto: string): never {
  if (codigoErp(error) === 'CAJA_CERRADA') throw new Error(TURNO_CERRADO_AL_PAGAR, { cause: error });
  if (codigoErp(error) === 'CLAVE_REUTILIZADA') throw new Error(PAGO_YA_REGISTRADO, { cause: error });
  falla(error, texto);
}

const INCOMPLETO = 'Los datos llegaron incompletos. Vuelva a cargar.';

export async function listarDeudas(companyId: string): Promise<DeudaProveedor[]> {
  const { data, error } = await supabaseErp.rpc('supplier_payables', { p_company: companyId });
  if (error) fallaLectura(error, 'No fue posible cargar los saldos con proveedores.');
  const r = deudasSchema.safeParse(data);
  if (!r.success) throw new Error(INCOMPLETO, { cause: r.error });
  return r.data;
}

// Compras confirmadas con saldo, la que vence antes arriba.
export async function listarCreditos(companyId: string): Promise<CreditoActivo[]> {
  const { data, error } = await supabaseErp.from('supplier_invoices')
    .select('id, supplier_id, doc_kind, fel_series, fel_number, invoice_date, due_date, total, amount_paid')
    .eq('company_id', companyId).eq('status', 'confirmada').neq('payment_status', 'pagada').order('due_date');
  if (error) falla(error, 'No fue posible cargar sus créditos.');
  return (data ?? []).map((f) => ({
    id: f.id, proveedorId: f.supplier_id, numero: numeroDocumento(f.doc_kind, f.fel_series, f.fel_number), fecha: f.invoice_date, vence: f.due_date,
    total: Number(f.total), pagado: Number(f.amount_paid), pendiente: Math.round((Number(f.total) - Number(f.amount_paid)) * CENTAVOS) / CENTAVOS,
  }));
}

export async function estadoCuentaProveedor(companyId: string, proveedorId: string): Promise<EstadoCuentaProveedor> {
  const { data, error } = await supabaseErp.rpc('supplier_statement', { p_company: companyId, p_supplier: proveedorId });
  if (error) fallaLectura(error, 'No fue posible cargar la cuenta del proveedor.');
  const r = estadoCuentaProveedorSchema.safeParse(data);
  if (!r.success) throw new Error(INCOMPLETO, { cause: r.error });
  return r.data;
}

// El payload tal cual lo lee pay_supplier (montos como texto con 2 decimales).
export function payloadPago(p: NuevoPagoProveedor, autorizacionId?: string | null) {
  return {
    supplier_id: p.proveedorId, amount: montoTexto(p.monto), method: p.metodo, money_account_id: p.cuentaId,
    ...(p.referencia ? { reference: p.referencia } : {}),
    ...(p.reparto.length > 0
      ? { allocations: p.reparto.map((r) => ({ document_id: r.documentoId, amount: montoTexto(r.monto) })) } : {}),
    ...(autorizacionId ? { approvals: { pago_proveedor: autorizacionId } } : {}),
  };
}

// clave: la misma en cada reintento del mismo pago (no se paga dos veces).
// Arriba del límite falla con NECESITA_PERMISO (ver lib/pagoProveedor.ts).
export async function pagarProveedor(companyId: string, clave: string, p: NuevoPagoProveedor,
  autorizacionId?: string | null): Promise<string> {
  const { data, error } = await supabaseErp.rpc('pay_supplier', {
    p_company: companyId, p_key: clave, p_payload: payloadPago(p, autorizacionId),
  });
  if (error) fallaPago(error, 'No fue posible guardar el pago.');
  return data;
}

// Devuelve la autorización pendiente (o la misma si ya se pidió), o null si no hace falta.
export async function pedirPermisoPago(companyId: string, clave: string, p: NuevoPagoProveedor,
  motivo: string | null): Promise<string | null> {
  const { data, error } = await supabaseErp.rpc('request_supplier_payment_approval', {
    p_company: companyId, p_key: clave, p_payload: payloadPago(p), ...(motivo ? { p_reason: motivo } : {}),
  });
  if (error) falla(error, 'No fue posible pedir el permiso.');
  return data ?? null;
}

// Solo el Dueño; devuelve el monto anulado.
export async function anularPagoProveedor(companyId: string, pagoId: string, motivo: string): Promise<number> {
  const { data, error } = await supabaseErp.rpc('void_supplier_payment', {
    p_company: companyId, p_payment: pagoId, p_reason: motivo,
  });
  if (error) falla(error, 'No fue posible anular el pago.');
  return Number(data);
}
