/**
 * pagosHechosService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los pagos a proveedores de un mes, con su cuenta y las compras que cubrieron.
 *
 * POR QUÉ EXISTE: El estado de cuenta (39) da los pagos de un solo proveedor; aquí se ven los de todos.
 *            La base solo muestra todos a quien supervisa la caja (payments_read, 35).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/facturas.ts
 * USADO EN:   hooks/usePagosHechos.ts
 * ---------------------------------------------------------------
 */
import { LOTE_FORMAS_PAGO } from '@/lib/constants';
import { moverMes } from '@/lib/dates';
import { mensajeErp } from '@/lib/erpErrores';
import { numeroDocumento } from '@/lib/facturas';
import { supabaseErp } from '@/lib/supabaseErp';
import type { PagoDelMes } from '@/types/porPagar';

function falla(error: unknown): never {
  throw new Error(mensajeErp(error, 'No fue posible cargar los pagos.'), { cause: error });
}

// Los ids viajan en la dirección: se piden por partes para no pasarse de largo.
function enLotes(ids: string[]): string[][] {
  const lotes: string[][] = [];
  for (let i = 0; i < ids.length; i += LOTE_FORMAS_PAGO) lotes.push(ids.slice(i, i + LOTE_FORMAS_PAGO));
  return lotes;
}

async function leerNumeros(ids: string[]): Promise<Map<string, string>> {
  const partes = await Promise.all(enLotes(Array.from(new Set(ids))).map(async (lote) => {
    const { data, error } = await supabaseErp.from('supplier_invoices').select('id, doc_kind, fel_series, fel_number').in('id', lote);
    if (error) falla(error);
    return data ?? [];
  }));
  return new Map(partes.flat().map((f) => [f.id, numeroDocumento(f.doc_kind, f.fel_series, f.fel_number)]));
}

// Qué compras cubrió cada pago.
async function leerDocumentos(pagos: string[]): Promise<Map<string, string[]>> {
  const partes = await Promise.all(enLotes(pagos).map(async (lote) => {
    const { data, error } = await supabaseErp.from('payment_allocations').select('payment_id, supplier_invoice_id').in('payment_id', lote);
    if (error) falla(error);
    return data ?? [];
  }));
  const cubre = partes.flat().flatMap((a) => (a.supplier_invoice_id ? [{ pago: a.payment_id, factura: a.supplier_invoice_id }] : []));
  const numeros = await leerNumeros(cubre.map((c) => c.factura));
  const documentos = new Map<string, string[]>();
  for (const c of cubre) documentos.set(c.pago, [...(documentos.get(c.pago) ?? []), numeros.get(c.factura) ?? 'Sin número']);
  return documentos;
}

// mes: primer día («2026-12-01»). El pago más nuevo arriba.
export async function listarPagosHechos(companyId: string, mes: string): Promise<PagoDelMes[]> {
  const [pagos, proveedores, cuentas] = await Promise.all([
    supabaseErp.from('payments').select('id, supplier_id, money_account_id, payment_date, amount, method, reference, status, void_reason')
      .eq('company_id', companyId).eq('direction', 'saliente').not('supplier_id', 'is', null)
      .gte('payment_date', mes).lt('payment_date', moverMes(mes, 1))
      .order('payment_date', { ascending: false }).order('created_at', { ascending: false }),
    supabaseErp.from('suppliers').select('id, name').eq('company_id', companyId),
    supabaseErp.from('money_accounts').select('id, name').eq('company_id', companyId),
  ]);
  const error = pagos.error ?? proveedores.error ?? cuentas.error;
  if (error) falla(error);
  const filas = pagos.data ?? [];
  const documentos = await leerDocumentos(filas.map((p) => p.id));
  const nombre = new Map((proveedores.data ?? []).map((p) => [p.id, p.name]));
  const cuenta = new Map((cuentas.data ?? []).map((c) => [c.id, c.name]));
  return filas.map((p) => ({
    id: p.id, proveedorId: p.supplier_id ?? '', proveedor: nombre.get(p.supplier_id ?? '') ?? 'Proveedor', fecha: p.payment_date,
    monto: Number(p.amount), forma: p.method, referencia: p.reference, cuenta: cuenta.get(p.money_account_id) ?? 'Cuenta',
    anulado: p.status === 'anulado', motivo: p.void_reason, documentos: documentos.get(p.id) ?? [],
  }));
}
