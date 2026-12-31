/**
 * kardexService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Leer los últimos movimientos de un producto (stock_moves)
 *            con el nombre de cada ubicación, documento y lote.
 *
 * POR QUÉ EXISTE: Única capa que lee el Kardex. stock_moves guarda ids;
 *            aquí se cambian por "Tienda", "Merma ME-000002" o "L2412"
 *            para que la pantalla solo pinte.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/kardex.ts
 * USADO EN:   hooks/useKardex.ts
 * ---------------------------------------------------------------
 */
import { MAX_KARDEX } from '@/lib/constants';
import { mensajeErp } from '@/lib/erpErrores';
import { nombreDocumento } from '@/lib/kardex';
import { supabaseErp } from '@/lib/supabaseErp';
import { lineaVendida, partirDescripcion, precioConUnidad } from '@/lib/textoVenta';
import type { DetalleMovimiento, MovimientoKardex, StockMoveRow } from '@/types/kardex';
import { costosDeMovimientos } from './costosService';

function falla(error: unknown): never {
  throw new Error(mensajeErp(error, 'No fue posible cargar los movimientos.'), { cause: error });
}

const unicos = (ids: (string | null)[]) => [...new Set(ids.filter((x): x is string => !!x))];

// Los ids de cada tipo de documento, para pedir solo esos.
function idsPorTipo(movs: StockMoveRow[], tipos: string[]) {
  return unicos(movs.filter((m) => tipos.includes(m.document_type)).map((m) => m.document_id));
}

async function nombres(companyId: string, movs: StockMoveRow[]) {
  const [ubicaciones, docs, ventas, compras, lotes] = await Promise.all([
    supabaseErp.from('locations').select('id, name').eq('company_id', companyId),
    supabaseErp.from('inventory_documents').select('id, kind, number, reason').in('id', idsPorTipo(movs, ['inventory'])),
    supabaseErp.from('sales').select('id, number, total, payment_status, customers(name)').in('id', idsPorTipo(movs, ['sale', 'sale_void'])),
    supabaseErp.from('purchase_receipts').select('id, number, suppliers(name)').in('id', idsPorTipo(movs, ['receipt', 'receipt_void'])),
    supabaseErp.from('lots').select('id, code').in('id', unicos(movs.map((m) => m.lot_id))),
  ]);
  const error = ubicaciones.error ?? docs.error ?? ventas.error ?? compras.error ?? lotes.error;
  if (error) falla(error);
  return {
    ubicacion: new Map((ubicaciones.data ?? []).map((u) => [u.id, u.name])),
    doc: new Map((docs.data ?? []).map((d) => [d.id, d])),
    numero: new Map([...(ventas.data ?? []), ...(compras.data ?? [])].map((d) => [d.id, d.number])),
    lote: new Map((lotes.data ?? []).map((l) => [l.id, l.code])),
    venta: new Map((ventas.data ?? []).map((v) => [v.id, v])),
    compra: new Map((compras.data ?? []).map((c) => [c.id, c])),
  };
}

// Qué llevó el cliente de este producto en cada venta: «1 Docena a Q120.00».
async function lineasDeVentas(ventaIds: string[], variantIds: string[]) {
  if (ventaIds.length === 0) return new Map<string, string[]>();
  const { data, error } = await supabaseErp.from('sale_lines').select('sale_id, quantity, factor, unit_price, description')
    .in('sale_id', ventaIds).in('variant_id', variantIds).order('line_no');
  if (error) falla(error);
  const porVenta = new Map<string, string[]>();
  for (const l of data ?? []) {
    const { producto, presentacion } = partirDescripcion(l.description);
    const pres = { nombre: presentacion, factor: Number(l.factor) || 1 };
    const texto = `${lineaVendida(Number(l.quantity), pres, producto)} · ${precioConUnidad(Number(l.unit_price), pres)}`;
    porVenta.set(l.sale_id, [...(porVenta.get(l.sale_id) ?? []), texto]);
  }
  return porVenta;
}

// El nombre de un join de PostgREST (puede llegar como objeto o lista).
function nombreJoin(x: unknown): string {
  const v = Array.isArray(x) ? x[0] : x;
  return v && typeof v === 'object' && 'name' in v && typeof v.name === 'string' ? v.name : '—';
}

type Nombres = Awaited<ReturnType<typeof nombres>>;

function detalleDe(m: StockMoveRow, n: Nombres, lineas: Map<string, string[]>): DetalleMovimiento | null {
  const v = n.venta.get(m.document_id);
  if (v && (m.document_type === 'sale' || m.document_type === 'sale_void')) {
    const pago = v.payment_status === 'pagada' || v.payment_status === 'parcial' ? v.payment_status : 'pendiente';
    return { tipo: 'venta', ventaId: v.id, numero: v.number, cliente: nombreJoin(v.customers), total: Number(v.total), pago, lineas: lineas.get(v.id) ?? [] };
  }
  const c = n.compra.get(m.document_id);
  return c ? { tipo: 'compra', proveedor: nombreJoin(c.suppliers) } : null;
}

// Del más nuevo al más viejo, hasta MAX_KARDEX.
// Todos los sabores (variantes) del producto juntos.
export async function listarKardex(companyId: string, variantIds: string[]): Promise<MovimientoKardex[]> {
  const { data, error } = await supabaseErp.from('stock_moves')
    .select('id, company_id, variant_id, lot_id, from_location_id, to_location_id, quantity, document_type, document_id, moved_at, note')
    .eq('company_id', companyId).in('variant_id', variantIds).order('id', { ascending: false }).limit(MAX_KARDEX);
  if (error) falla(error);
  const movs = data ?? [];
  if (movs.length === 0) return [];
  const [n, costos] = await Promise.all([nombres(companyId, movs), costosDeMovimientos(companyId, movs.map((m) => m.id))]);
  const lineas = await lineasDeVentas([...n.venta.keys()], variantIds);
  return movs.map((m) => {
    const doc = n.doc.get(m.document_id);
    return {
      id: m.id, fecha: m.moved_at, cantidad: Number(m.quantity), costo: costos.get(m.id) ?? 0,
      documento: doc ? nombreDocumento(doc.kind, doc.number) : nombreDocumento(m.document_type, n.numero.get(m.document_id) ?? null),
      deId: m.from_location_id, de: n.ubicacion.get(m.from_location_id) ?? '—',
      aId: m.to_location_id, a: n.ubicacion.get(m.to_location_id) ?? '—',
      lote: m.lot_id ? n.lote.get(m.lot_id) ?? null : null,
      nota: m.note ?? doc?.reason ?? null,
      detalle: detalleDe(m, n, lineas),
    };
  });
}
