/**
 * facturaService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Compras registradas (factura, recibo o sin documento):
 *            listarlas, confirmar una nueva sobre una o varias
 *            recepciones y anotar después el número que quedó pendiente.
 *
 * POR QUÉ EXISTE: Única capa que habla con supplier_invoices,
 *            confirm_supplier_invoice y complete_supplier_document. El
 *            documento nunca se escribe directo: la RPC revisa que no se
 *            repita, que la recepción no tenga ya su compra y deja la
 *            cuenta por pagar y la contabilidad en un solo paso.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/facturas.ts
 * USADO EN:   hooks/useFacturas.ts, hooks/useCompra.ts, hooks/useReporteContador.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { numeroDocumento, PREFIJO_SIN_NUMERO } from '@/lib/facturas';
import { supabaseErp } from '@/lib/supabaseErp';
import type { Proveedor } from '@/types/compras';
import type { Factura } from '@/types/facturas';
import type { Json } from '@/types/supabaseErp';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

const COLUMNAS = 'id, company_id, supplier_id, doc_kind, fel_series, fel_number, invoice_date, due_date, status, total, amount_paid, payment_status';

// Compras confirmadas, la más nueva arriba.
export async function listarFacturas(companyId: string, proveedores: Proveedor[]): Promise<Factura[]> {
  const { data, error } = await supabaseErp.from('supplier_invoices').select(COLUMNAS)
    .eq('company_id', companyId).eq('status', 'confirmada').order('invoice_date', { ascending: false });
  if (error) falla(error, 'No pudimos cargar las compras registradas.');
  const provs = new Map(proveedores.map((p) => [p.id, p.nombre]));
  return (data ?? []).map((f) => ({
    id: f.id, tipo: f.doc_kind, numero: numeroDocumento(f.doc_kind, f.fel_series, f.fel_number),
    sinNumero: f.fel_number.startsWith(PREFIJO_SIN_NUMERO), proveedorId: f.supplier_id, proveedor: provs.get(f.supplier_id) ?? '',
    fecha: f.invoice_date, vence: f.due_date, total: Number(f.total), pagado: Number(f.amount_paid), estadoPago: f.payment_status,
  }));
}

// p_payload como lo arma lib/facturas.ts (aPayloadCompra). Devuelve el id.
export async function confirmarFactura(companyId: string, clave: string, payload: Json): Promise<string> {
  const { data, error } = await supabaseErp.rpc('confirm_supplier_invoice', { p_company: companyId, p_key: clave, p_payload: payload });
  if (error) falla(error, 'No pudimos registrar la compra.');
  return data;
}

export async function completarDocumento(companyId: string, facturaId: string, serie: string, numero: string): Promise<void> {
  const { error } = await supabaseErp.rpc('complete_supplier_document', {
    p_company: companyId, p_invoice: facturaId, p_series: serie, p_number: numero, p_uuid: '',
  });
  if (error) falla(error, 'No pudimos guardar el número.');
}

// Separa el IVA de una factura que se guardó sin él (el total no cambia). Deja asiento y bitácora.
export async function corregirIvaCompra(companyId: string, facturaId: string, motivo: string): Promise<void> {
  const { error } = await supabaseErp.rpc('correct_supplier_invoice_vat', { p_company: companyId, p_invoice: facturaId, p_reason: motivo });
  if (error) throw new Error(mensajeErp(error, 'No pudimos corregir el IVA de la factura.'), { cause: error });
}
