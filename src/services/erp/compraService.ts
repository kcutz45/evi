/**
 * compraService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Proveedores (leer, crear, editar, archivar) y recepciones
 *            de mercadería (listar y confirmar).
 *
 * POR QUÉ EXISTE: Única capa que habla con suppliers, purchase_receipts
 *            y confirm_purchase_receipt. La recepción nunca se escribe
 *            directo: la RPC mueve el inventario, el costo y la
 *            contabilidad en un solo paso.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/proveedores.ts
 * USADO EN:   hooks/useProveedores.ts, hooks/useCompras.ts, hooks/useRecepcion.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { aProveedor, separaIva, type ProveedorValido } from '@/lib/proveedores';
import { factorIva } from '@/lib/recepcion';
import { supabaseErp } from '@/lib/supabaseErp';
import type { Proveedor, PurchaseReceiptLineRow, Recepcion } from '@/types/compras';
import type { Json } from '@/types/supabaseErp';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

const COLUMNAS_PROVEEDOR = 'id, company_id, nit, name, phone, contact_name, credit_days, tax_regime, archived';

export async function listarProveedores(companyId: string): Promise<Proveedor[]> {
  const { data, error } = await supabaseErp.from('suppliers').select(COLUMNAS_PROVEEDOR)
    .eq('company_id', companyId).order('name');
  if (error) falla(error, 'No pudimos cargar los proveedores.');
  return (data ?? []).map(aProveedor);
}

const aFila = (d: ProveedorValido) => ({
  nit: d.nit, name: d.nombre, phone: d.telefono || null, contact_name: d.contacto || null, credit_days: d.diasCredito,
  tax_regime: d.documento,
});

// id null = nuevo. Devuelve el proveedor guardado.
export async function guardarProveedor(companyId: string, id: string | null, d: ProveedorValido): Promise<Proveedor> {
  const consulta = id
    ? supabaseErp.from('suppliers').update(aFila(d)).eq('id', id).eq('company_id', companyId)
    : supabaseErp.from('suppliers').insert({ company_id: companyId, ...aFila(d) });
  const { data, error } = await consulta.select(COLUMNAS_PROVEEDOR).single();
  if (error?.code === '23505') throw new Error('Ya tenés un proveedor con ese NIT.', { cause: error });
  if (error) falla(error, 'No pudimos guardar el proveedor.');
  return aProveedor(data);
}

export async function archivarProveedor(companyId: string, id: string, archivar: boolean): Promise<void> {
  const { error } = await supabaseErp.from('suppliers').update({ archived: archivar }).eq('id', id).eq('company_id', companyId);
  if (error) falla(error, 'No pudimos archivar el proveedor.');
}

const valor = (ls: PurchaseReceiptLineRow[]) => Math.round(ls.reduce((t, l) => t + l.quantity * l.unit_cost, 0) * 100) / 100;

// Recepciones confirmadas, la más nueva arriba, con su valor y si ya tienen factura.
// costo = lo guardado (sin IVA); valor = como en el papel (con IVA si es régimen general).
export async function listarRecepciones(companyId: string, proveedores: Proveedor[]): Promise<Recepcion[]> {
  const [recepciones, ubicaciones] = await Promise.all([
    supabaseErp.from('purchase_receipts').select('id, company_id, supplier_id, location_id, number, status, business_date, confirmed_at')
      .eq('company_id', companyId).eq('status', 'confirmada').order('confirmed_at', { ascending: false }),
    supabaseErp.from('locations').select('id, name').eq('company_id', companyId),
  ]);
  if (recepciones.error ?? ubicaciones.error) falla(recepciones.error ?? ubicaciones.error, 'No pudimos cargar las compras.');
  const ids = (recepciones.data ?? []).map((r) => r.id);
  const [lineas, facturas] = await Promise.all([
    supabaseErp.from('purchase_receipt_lines').select('receipt_id, quantity, unit_cost, is_bonus').in('receipt_id', ids),
    supabaseErp.from('supplier_invoice_receipts').select('invoice_id, receipt_id').in('receipt_id', ids),
  ]);
  if (lineas.error ?? facturas.error) falla(lineas.error ?? facturas.error, 'No pudimos cargar las compras.');
  const facturadas = new Set((facturas.data ?? []).map((f) => f.receipt_id));
  const provs = new Map(proveedores.map((p) => [p.id, p]));
  const ubis = new Map((ubicaciones.data ?? []).map((u) => [u.id, u.name]));
  return (recepciones.data ?? []).map((r) => {
    const suyas = (lineas.data ?? []).filter((l) => l.receipt_id === r.id);
    const prov = provs.get(r.supplier_id);
    const costo = valor(suyas);
    return {
      id: r.id, numero: r.number ?? '', fecha: r.confirmed_at ?? r.business_date,
      proveedorId: r.supplier_id, proveedor: prov?.nombre ?? '', ubicacion: ubis.get(r.location_id) ?? '',
      lineas: suyas.length, costo, valor: Math.round(costo * factorIva(separaIva(prov)) * 100) / 100, facturada: facturadas.has(r.id),
    };
  });
}

// p_payload como lo espera 11_rpc_compras_inventario.sql. Devuelve el id.
export async function confirmarRecepcion(companyId: string, clave: string, payload: Json): Promise<string> {
  const { data, error } = await supabaseErp.rpc('confirm_purchase_receipt', { p_company: companyId, p_key: clave, p_payload: payload });
  if (error) falla(error, 'No pudimos guardar la recepción.');
  return data;
}
