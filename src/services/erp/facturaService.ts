/**
 * facturaService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Compras registradas (factura, recibo o sin documento):
 *            listarlas, confirmar una nueva sobre una o varias
 *            recepciones y anotar después el número que quedó pendiente.
 *
 * POR QUÉ EXISTE: Única capa que habla con supplier_invoices,
 *            confirm_supplier_invoice, complete_supplier_document y
 *            void_purchase. El
 *            documento nunca se escribe directo: la RPC revisa que no se
 *            repita, que la recepción no tenga ya su compra y deja la
 *            cuenta por pagar y la contabilidad en un solo paso.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/facturas.ts
 * USADO EN:   hooks/useFacturas.ts, hooks/useCompra.ts, hooks/useReporteContador.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { numeroDocumento, PREFIJO_SIN_NUMERO } from '@/lib/facturas';
import { supabaseErp } from '@/lib/supabaseErp';
import type { Proveedor } from '@/types/compras';
import type { Factura, FacturaAnulada } from '@/types/facturas';
import type { Json } from '@/types/supabaseErp';
import { seguimientoPedidos } from './rutaService';

// Respuesta de void_purchase (27 y 28).
const resultadoAnular = z.object({ pagos_anulados: z.number(), monto_devuelto: z.coerce.number() });

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

const COLUMNAS = 'id, company_id, supplier_id, doc_kind, fel_series, fel_number, invoice_date, due_date, status, total, amount_paid, payment_status';

// Las compras en ruta (60) a las que les falta mercadería.
async function comprasPorRecibir(companyId: string): Promise<Map<string, 'todo' | 'parte'>> {
  const pedidos = [...((await seguimientoPedidos(companyId))?.values() ?? [])];
  return new Map(pedidos.flatMap((p) => {
    if (!p.factura || (p.estado !== 'confirmada' && p.estado !== 'recibida_parcial')) return [];
    return [[p.factura.id, p.estado === 'confirmada' ? 'todo' : 'parte'] as const];
  }));
}

// Compras confirmadas, la más nueva arriba.
export async function listarFacturas(companyId: string, proveedores: Proveedor[]): Promise<Factura[]> {
  const [{ data, error }, porRecibir] = await Promise.all([
    supabaseErp.from('supplier_invoices').select(COLUMNAS)
      .eq('company_id', companyId).eq('status', 'confirmada').order('invoice_date', { ascending: false }),
    comprasPorRecibir(companyId),
  ]);
  if (error) falla(error, 'No fue posible cargar las compras registradas.');
  const provs = new Map(proveedores.map((p) => [p.id, p.nombre]));
  return (data ?? []).map((f) => ({
    id: f.id, tipo: f.doc_kind, numero: numeroDocumento(f.doc_kind, f.fel_series, f.fel_number),
    sinNumero: f.fel_number.startsWith(PREFIJO_SIN_NUMERO), proveedorId: f.supplier_id, proveedor: provs.get(f.supplier_id) ?? '',
    fecha: f.invoice_date, vence: f.due_date, total: Number(f.total), pagado: Number(f.amount_paid), estadoPago: f.payment_status, porRecibir: porRecibir.get(f.id) ?? null,
  }));
}

// p_payload como lo arma lib/facturas.ts (aPayloadCompra). Devuelve el id.
export async function confirmarFactura(companyId: string, clave: string, payload: Json): Promise<string> {
  const { data, error } = await supabaseErp.rpc('confirm_supplier_invoice', { p_company: companyId, p_key: clave, p_payload: payload });
  if (error) falla(error, 'No fue posible registrar la compra.');
  return data;
}

export async function completarDocumento(companyId: string, facturaId: string, serie: string, numero: string): Promise<void> {
  const { error } = await supabaseErp.rpc('complete_supplier_document', {
    p_company: companyId, p_invoice: facturaId, p_series: serie, p_number: numero, p_uuid: '',
  });
  if (error) falla(error, 'No fue posible guardar el número.');
}

// Separa el IVA de una factura que se guardó sin él (el total no cambia). Deja asiento y bitácora.
export async function corregirIvaCompra(companyId: string, facturaId: string, motivo: string): Promise<void> {
  const { error } = await supabaseErp.rpc('correct_supplier_invoice_vat', { p_company: companyId, p_invoice: facturaId, p_reason: motivo });
  if (error) throw new Error(mensajeErp(error, 'No fue posible corregir el IVA de la factura.'), { cause: error });
}

// Anula una compra mal registrada: revierte su asiento, sus ajustes de IVA y sus pagos.
// quedaMercaderia = false: también anula sus entregas (la mercadería vuelve al proveedor).
// Devuelve cuánto dinero volvió a las cuentas (0 si no se había pagado).
export async function anularCompra(companyId: string, facturaId: string, motivo: string, quedaMercaderia: boolean): Promise<number> {
  const { data, error } = await supabaseErp.rpc('void_purchase', {
    p_company: companyId, p_invoice: facturaId, p_reason: motivo, p_keep_goods: quedaMercaderia,
  });
  if (error) falla(error, 'No fue posible anular la compra.');
  return resultadoAnular.safeParse(data).data?.monto_devuelto ?? 0;
}

// Compras anuladas, la última anulada arriba. El nombre de quien anuló solo sale si el perfil se puede leer.
export async function listarAnuladas(companyId: string, proveedores: Proveedor[]): Promise<FacturaAnulada[]> {
  const { data, error } = await supabaseErp.from('supplier_invoices').select(`${COLUMNAS}, voided_at, void_reason, voided_by`)
    .eq('company_id', companyId).eq('status', 'anulada').order('voided_at', { ascending: false });
  if (error) falla(error, 'No fue posible cargar las compras anuladas.');
  const quienes = Array.from(new Set((data ?? []).flatMap((f) => (f.voided_by ? [f.voided_by] : []))));
  const perfiles = quienes.length === 0 ? [] : (await supabaseErp.from('user_profiles').select('id, full_name').in('id', quienes)).data ?? [];
  const nombres = new Map(perfiles.map((p) => [p.id, p.full_name]));
  const provs = new Map(proveedores.map((p) => [p.id, p.nombre]));
  return (data ?? []).map((f) => ({
    id: f.id, tipo: f.doc_kind, numero: numeroDocumento(f.doc_kind, f.fel_series, f.fel_number), proveedor: provs.get(f.supplier_id) ?? '',
    fecha: f.invoice_date, total: Number(f.total), anuladaEl: f.voided_at ?? f.invoice_date, motivo: f.void_reason ?? '',
    anuladaPor: (f.voided_by && nombres.get(f.voided_by)) || null,
  }));
}
