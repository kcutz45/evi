/**
 * compraService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Proveedores (leer, crear, editar, archivar) y recepciones
 *            de mercadería (listar y confirmar).
 *
 * POR QUÉ EXISTE: Única capa que habla con suppliers, purchase_receipts,
 *            confirm_purchase_receipt y void_purchase_receipt. La recepción nunca se escribe
 *            directo: la RPC mueve el inventario, el costo y la
 *            contabilidad en un solo paso.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/proveedores.ts
 * USADO EN:   hooks/useProveedores.ts, hooks/useCompras.ts, hooks/useRecepcion.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { aProveedor, separaIva, type ProveedorValido } from '@/lib/proveedores';
import { factorGuardado } from '@/lib/recepcion';
import { supabaseErp } from '@/lib/supabaseErp';
import type { Proveedor, PurchaseReceiptLineRow, Recepcion } from '@/types/compras';
import type { Json } from '@/types/supabaseErp';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

// Un solo texto literal: supabase-js deduce el tipo de la fila a partir de él.
const COLUMNAS_PROVEEDOR = 'id, company_id, nit, name, phone, contact_name, credit_days, tax_regime, archived, order_mode, order_days, delivery_lag, every_weeks, cycle_start';

export async function listarProveedores(companyId: string): Promise<Proveedor[]> {
  const { data, error } = await supabaseErp.from('suppliers').select(COLUMNAS_PROVEEDOR)
    .eq('company_id', companyId).order('name');
  if (error) falla(error, 'No fue posible cargar los proveedores.');
  return (data ?? []).map(aProveedor);
}

const aFila = (d: ProveedorValido) => ({
  nit: d.nit, name: d.nombre, phone: d.telefono || null, contact_name: d.contacto || null, credit_days: d.diasCredito,
  tax_regime: d.documento, order_mode: d.pedido.forma, order_days: d.pedido.dias, delivery_lag: d.pedido.entregaEn,
  every_weeks: d.pedido.cadaSemanas, cycle_start: d.pedido.desde,
});

// id null = nuevo. Devuelve el proveedor guardado.
export async function guardarProveedor(companyId: string, id: string | null, d: ProveedorValido): Promise<Proveedor> {
  const consulta = id
    ? supabaseErp.from('suppliers').update(aFila(d)).eq('id', id).eq('company_id', companyId)
    : supabaseErp.from('suppliers').insert({ company_id: companyId, ...aFila(d) });
  const { data, error } = await consulta.select(COLUMNAS_PROVEEDOR).single();
  if (error?.code === '23505') throw new Error('Ya tiene un proveedor con ese NIT.', { cause: error });
  if (error) falla(error, 'No fue posible guardar el proveedor.');
  return aProveedor(data);
}

export async function archivarProveedor(companyId: string, id: string, archivar: boolean): Promise<void> {
  const { error } = await supabaseErp.from('suppliers').update({ archived: archivar }).eq('id', id).eq('company_id', companyId);
  if (error) falla(error, 'No fue posible archivar el proveedor.');
}

const valor = (ls: PurchaseReceiptLineRow[], general = false) =>
  Math.round(ls.reduce((t, l) => t + l.quantity * l.unit_cost * factorGuardado(general, l.cost_as_paid), 0) * 100) / 100;

interface EstadoCompras {
  conCompra: Set<string>;
  // Entrega → cuándo se anuló su última compra (la mercadería se quedó).
  anuladaEl: Map<string, string>;
}

// Una recepción cuya compra se anuló (27_anular_compra.sql) vuelve a quedar sin registrar.
async function estadoCompras(enlaces: { invoice_id: string; receipt_id: string }[]): Promise<EstadoCompras> {
  const ids = Array.from(new Set(enlaces.map((e) => e.invoice_id)));
  if (ids.length === 0) return { conCompra: new Set(), anuladaEl: new Map() };
  const { data, error } = await supabaseErp.from('supplier_invoices').select('id, voided_at').in('id', ids).eq('status', 'anulada');
  if (error) falla(error, 'No fue posible cargar las compras.');
  const anuladas = new Map((data ?? []).map((f) => [f.id, f.voided_at ?? '']));
  const conCompra = new Set(enlaces.filter((e) => !anuladas.has(e.invoice_id)).map((e) => e.receipt_id));
  const anuladaEl = new Map<string, string>();
  for (const e of enlaces) {
    const cuando = anuladas.get(e.invoice_id);
    if (cuando && cuando > (anuladaEl.get(e.receipt_id) ?? '')) anuladaEl.set(e.receipt_id, cuando);
  }
  return { conCompra, anuladaEl };
}

// Entrega sin compra que no llegó o se anotó por error: la mercadería vuelve al proveedor.
export async function anularEntrega(companyId: string, recepcionId: string, motivo: string): Promise<void> {
  const { error } = await supabaseErp.rpc('void_purchase_receipt', { p_company: companyId, p_receipt: recepcionId, p_reason: motivo });
  if (error) falla(error, 'No fue posible anular la entrega.');
}

// Recepciones confirmadas, la más nueva arriba, con su valor y si ya tienen factura.
// costo = lo guardado; valor = como en el documento (distintos solo en lo anterior al SQL 65).
export async function listarRecepciones(companyId: string, proveedores: Proveedor[]): Promise<Recepcion[]> {
  const [recepciones, ubicaciones] = await Promise.all([
    supabaseErp.from('purchase_receipts').select('id, company_id, supplier_id, location_id, number, status, business_date, confirmed_at, confirmed_by')
      .eq('company_id', companyId).eq('status', 'confirmada').order('confirmed_at', { ascending: false }),
    supabaseErp.from('locations').select('id, name').eq('company_id', companyId),
  ]);
  if (recepciones.error ?? ubicaciones.error) falla(recepciones.error ?? ubicaciones.error, 'No fue posible cargar las compras.');
  const ids = (recepciones.data ?? []).map((r) => r.id);
  const [lineas, facturas] = await Promise.all([
    supabaseErp.from('purchase_receipt_lines').select('receipt_id, quantity, unit_cost, cost_as_paid, is_bonus').in('receipt_id', ids),
    supabaseErp.from('supplier_invoice_receipts').select('invoice_id, receipt_id').in('receipt_id', ids),
  ]);
  if (lineas.error ?? facturas.error) falla(lineas.error ?? facturas.error, 'No fue posible cargar las compras.');
  const compras = await estadoCompras(facturas.data ?? []);
  const provs = new Map(proveedores.map((p) => [p.id, p]));
  const ubis = new Map((ubicaciones.data ?? []).map((u) => [u.id, u.name]));
  return (recepciones.data ?? []).map((r) => {
    const suyas = (lineas.data ?? []).filter((l) => l.receipt_id === r.id);
    const prov = provs.get(r.supplier_id);
    return {
      id: r.id, numero: r.number ?? '', fecha: r.confirmed_at ?? r.business_date,
      proveedorId: r.supplier_id, proveedor: prov?.nombre ?? '', recibioId: r.confirmed_by, ubicacion: ubis.get(r.location_id) ?? '',
      lineas: suyas.length, costo: valor(suyas), valor: valor(suyas, separaIva(prov)), talCual: suyas.every((l) => l.cost_as_paid), facturada: compras.conCompra.has(r.id),
      compraAnulada: compras.conCompra.has(r.id) ? null : compras.anuladaEl.get(r.id) ?? null,
    };
  });
}

// El número (R-000013) de una recepción recién guardada: la compra sin documento lo usa.
export async function numeroRecepcion(companyId: string, id: string): Promise<string> {
  const { data, error } = await supabaseErp.from('purchase_receipts').select('number').eq('company_id', companyId).eq('id', id).single();
  if (error) falla(error, 'No fue posible leer la recepción.');
  return data.number ?? '';
}

// p_payload como lo espera 11_rpc_compras_inventario.sql. Devuelve el id.
export async function confirmarRecepcion(companyId: string, clave: string, payload: Json): Promise<string> {
  const { data, error } = await supabaseErp.rpc('confirm_purchase_receipt', { p_company: companyId, p_key: clave, p_payload: payload });
  if (error) falla(error, 'No fue posible guardar la recepción.');
  return data;
}

// Dónde se guardó la última mercadería que entró: Confirmar la propone así no hay que elegirla cada vez.
export async function ultimaUbicacionRecepcion(companyId: string): Promise<string | null> {
  const { data, error } = await supabaseErp.from('purchase_receipts').select('location_id')
    .eq('company_id', companyId).eq('status', 'confirmada').order('confirmed_at', { ascending: false }).limit(1);
  if (error) falla(error, 'No fue posible consultar la última ubicación.');
  return data?.[0]?.location_id ?? null;
}
