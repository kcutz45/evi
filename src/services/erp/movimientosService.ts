/**
 * movimientosService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Leer los últimos movimientos de inventario de la empresa
 *            (todos los productos) con el nombre del producto, del sabor,
 *            de las ubicaciones y del documento que los originó.
 *
 * POR QUÉ EXISTE: Historial «Movimientos» pedido por el cliente
 *            (17-dic-2026). stock_moves guarda ids; aquí se cambian por
 *            nombres para que la pantalla solo pinte. Solo lee.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/kardex.ts, lib/movimientos.ts
 * USADO EN:   hooks/useMovimientos.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { nombreDocumento } from '@/lib/kardex';
import { claseDe, TIPOS_FILTRO } from '@/lib/movimientos';
import { supabaseErp } from '@/lib/supabaseErp';
import type { StockMoveRow } from '@/types/kardex';
import type { FiltroMovimientos, MovimientoPlano } from '@/types/movimientos';

// Filas de stock_moves por carga: una venta de 5 productos son 5 filas.
const MAX_FILAS = 500;

function falla(error: unknown): never {
  throw new Error(mensajeErp(error, 'No fue posible cargar los movimientos.'), { cause: error });
}

const unicos = (ids: (string | null)[]) => [...new Set(ids.filter((x): x is string => !!x))];
const idsDe = (movs: StockMoveRow[], tipos: string[]) => unicos(movs.filter((m) => tipos.includes(m.document_type)).map((m) => m.document_id));

async function documentos(companyId: string, movs: StockMoveRow[]) {
  const [ubic, docs, ventas, compras] = await Promise.all([
    supabaseErp.from('locations').select('id, name, kind').eq('company_id', companyId),
    supabaseErp.from('inventory_documents').select('id, kind, number, reason').in('id', idsDe(movs, ['inventory'])),
    supabaseErp.from('sales').select('id, number').in('id', idsDe(movs, ['sale', 'sale_void'])),
    supabaseErp.from('purchase_receipts').select('id, number').in('id', idsDe(movs, ['receipt', 'receipt_void'])),
  ]);
  const error = ubic.error ?? docs.error ?? ventas.error ?? compras.error;
  if (error) falla(error);
  return {
    ubicacion: new Map((ubic.data ?? []).map((u) => [u.id, u.name])),
    internas: new Set((ubic.data ?? []).filter((u) => u.kind === 'interna').map((u) => u.id)),
    doc: new Map((docs.data ?? []).map((d) => [d.id, d])),
    numero: new Map([...(ventas.data ?? []), ...(compras.data ?? [])].map((d) => [d.id, d.number])),
  };
}

// Sabor → producto, y si el producto tiene más de un sabor (solo entonces se nombra).
async function productos(movs: StockMoveRow[]) {
  const sabores = await supabaseErp.from('product_variants').select('id, name, product_id').in('id', unicos(movs.map((m) => m.variant_id)));
  if (sabores.error) falla(sabores.error);
  const ids = unicos((sabores.data ?? []).map((s) => s.product_id));
  const [prods, unidades, todos] = await Promise.all([
    supabaseErp.from('products').select('id, name, base_unit').in('id', ids),
    supabaseErp.from('units').select('code, name'),
    supabaseErp.from('product_variants').select('product_id').in('product_id', ids),
  ]);
  const error = prods.error ?? unidades.error ?? todos.error;
  if (error) falla(error);
  const cuenta = new Map<string, number>();
  (todos.data ?? []).forEach((v) => cuenta.set(v.product_id, (cuenta.get(v.product_id) ?? 0) + 1));
  const unidad = new Map((unidades.data ?? []).map((u) => [u.code, u.name.toLowerCase()]));
  const prod = new Map((prods.data ?? []).map((p) => [p.id, { nombre: p.name, unidad: unidad.get(p.base_unit) ?? p.base_unit }]));
  return new Map((sabores.data ?? []).map((s) => [s.id, {
    productoId: s.product_id, producto: prod.get(s.product_id)?.nombre ?? 'Producto', unidad: prod.get(s.product_id)?.unidad ?? '', sabor: (cuenta.get(s.product_id) ?? 0) > 1 ? s.name : null,
  }]));
}

async function leerFilas(companyId: string, filtro: FiltroMovimientos): Promise<StockMoveRow[]> {
  let q = supabaseErp.from('stock_moves')
    .select('id, company_id, variant_id, lot_id, from_location_id, to_location_id, quantity, unit_cost, document_type, document_id, moved_at, note')
    .eq('company_id', companyId);
  const tipos = TIPOS_FILTRO[filtro];
  if (tipos) q = q.in('document_type', tipos);
  const { data, error } = await q.order('id', { ascending: false }).limit(MAX_FILAS);
  if (error) falla(error);
  return data ?? [];
}

// Del más nuevo al más viejo. El filtro por clase de inventario (ajuste, merma…) lo termina lib/movimientos.
export async function listarMovimientos(companyId: string, filtro: FiltroMovimientos): Promise<MovimientoPlano[]> {
  const movs = await leerFilas(companyId, filtro);
  if (movs.length === 0) return [];
  const [n, prod] = await Promise.all([documentos(companyId, movs), productos(movs)]);
  return movs.map((m) => {
    const doc = n.doc.get(m.document_id) ?? null;
    const p = prod.get(m.variant_id);
    const cantidad = Number(m.quantity);
    const cambio = (n.internas.has(m.to_location_id) ? cantidad : 0) - (n.internas.has(m.from_location_id) ? cantidad : 0);
    return {
      id: m.id, clave: `${m.document_type}:${m.document_id}`, clase: claseDe(m.document_type, doc?.kind ?? null),
      documento: doc ? nombreDocumento(doc.kind, doc.number) : nombreDocumento(m.document_type, n.numero.get(m.document_id) ?? null),
      fecha: m.moved_at, nota: m.note ?? doc?.reason ?? null,
      producto: p?.producto ?? 'Producto', productoId: p?.productoId ?? '', sabor: p?.sabor ?? null, unidad: p?.unidad ?? '',
      cantidad, de: n.ubicacion.get(m.from_location_id) ?? '—', a: n.ubicacion.get(m.to_location_id) ?? '—', cambio,
    };
  });
}
