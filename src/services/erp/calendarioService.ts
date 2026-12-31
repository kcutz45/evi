/**
 * calendarioService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lee lo que tiene fecha hasta el último día que se está viendo:
 *            pedidos, días de proveedor, facturas por pagar, ventas al
 *            crédito y lotes con existencia.
 *
 * POR QUÉ EXISTE: El calendario del Dashboard junta cinco módulos. Solo
 *            pide lo que el rol puede ver, y la base vuelve a revisarlo (RLS).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/calendarioDia.ts, services/erp/compraService.ts
 * USADO EN:   hooks/useCalendarioDia.ts
 * ---------------------------------------------------------------
 */
import { CALENDARIO_VACIO, type DatosCalendario, type LoteCalendario, type PedidoCalendario, type SaldoCalendario, type TipoCalendario, type VisitaCalendario } from '@/lib/calendarioDia';
import { hoyGT } from '@/lib/dates';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import type { Proveedor } from '@/types/compras';
import { listarProveedores } from './compraService';
import { listarFijosPorPagar } from './gastoService';
import { acuerdosDePedidos } from './pedidoArmadoService';

// Van en la dirección de la consulta: más de esto y la petición sale demasiado larga.
const LOTES_CALENDARIO = 150;

export interface RangoCalendario { desde: string; hasta: string }

function falla(error: unknown): never {
  throw new Error(mensajeErp(error, 'No fue posible cargar el calendario.'), { cause: error });
}

// Los abiertos (aunque estén atrasados) y los hechos en la semana, para marcar «Listo».
async function pedidos(companyId: string, { desde, hasta }: RangoCalendario, vePagos: boolean): Promise<PedidoCalendario[]> {
  const [{ data, error }, acuerdos] = await Promise.all([
    supabaseErp.from('purchase_orders').select('id, supplier_id, number, status, expected_date, created_at')
      .eq('company_id', companyId).in('status', ['confirmada', 'recibida_parcial', 'recibida', 'cerrada'])
      .or(`and(status.in.(confirmada,recibida_parcial),expected_date.lte.${hasta}),created_at.gte.${desde}`),
    vePagos ? acuerdosDePedidos(companyId) : [],
  ]);
  if (error) falla(error);
  const pagaEl = new Map(acuerdos.map((a) => [a.pedidoId, a.paga]));
  return data.map((o) => ({
    id: o.id, proveedorId: o.supplier_id, numero: o.number ?? '', creado: hoyGT(new Date(o.created_at)),
    llega: o.expected_date ?? hoyGT(new Date(o.created_at)), abierto: o.status === 'confirmada' || o.status === 'recibida_parcial',
    paga: o.status === 'confirmada' ? pagaEl.get(o.id) ?? null : null,
  }));
}

async function visitas(companyId: string): Promise<VisitaCalendario[]> {
  const { data, error } = await supabaseErp.from('supplier_visitors').select('id, supplier_id, name, product_line, visit_days')
    .eq('company_id', companyId).eq('archived', false);
  if (error) falla(error);
  return data.map((v) => ({ id: v.id, proveedorId: v.supplier_id, nombre: v.name, linea: v.product_line, dias: v.visit_days }));
}

async function pagos(companyId: string, hasta: string, proveedores: Promise<Proveedor[]>): Promise<SaldoCalendario[]> {
  const { data, error } = await supabaseErp.from('supplier_invoices').select('supplier_id, due_date, total, amount_paid')
    .eq('company_id', companyId).eq('status', 'confirmada').neq('payment_status', 'pagada').lte('due_date', hasta);
  if (error) falla(error);
  const nombre = new Map((await proveedores).map((p) => [p.id, p.nombre]));
  return data.map((f) => ({ quienId: f.supplier_id, quien: nombre.get(f.supplier_id) ?? 'Proveedor', vence: f.due_date, saldo: Number(f.total) - Number(f.amount_paid) }));
}

async function cobros(companyId: string, hasta: string): Promise<SaldoCalendario[]> {
  const { data, error } = await supabaseErp.from('sales').select('customer_id, customer_name, due_date, total, amount_paid')
    .eq('company_id', companyId).eq('status', 'confirmada').eq('is_credit', true).neq('payment_status', 'pagada').lte('due_date', hasta);
  if (error) falla(error);
  return data.map((v) => ({ quienId: v.customer_id, quien: v.customer_name, vence: v.due_date ?? hasta, saldo: Number(v.total) - Number(v.amount_paid) }));
}

// Solo lotes que todavía tienen existencia en una ubicación propia.
async function lotes(companyId: string, hasta: string): Promise<LoteCalendario[]> {
  const [porVencer, propias] = await Promise.all([
    supabaseErp.from('lots').select('id, variant_id, expiry_date').eq('company_id', companyId).lte('expiry_date', hasta)
      .order('expiry_date', { ascending: false }).limit(LOTES_CALENDARIO),
    supabaseErp.from('locations').select('id').eq('company_id', companyId).eq('kind', 'interna').eq('archived', false),
  ]);
  if (porVencer.error ?? propias.error) falla(porVencer.error ?? propias.error);
  const filas = porVencer.data ?? [];
  if (filas.length === 0) return [];
  const niveles = await supabaseErp.from('stock_levels').select('lot_id, quantity').eq('company_id', companyId).gt('quantity', 0)
    .in('lot_id', filas.map((l) => l.id)).in('location_id', (propias.data ?? []).map((u) => u.id));
  if (niveles.error) falla(niveles.error);
  const existencia = new Map<string, number>();
  for (const n of niveles.data) if (n.lot_id) existencia.set(n.lot_id, (existencia.get(n.lot_id) ?? 0) + Number(n.quantity));
  const vivos = filas.filter((l) => existencia.has(l.id));
  if (vivos.length === 0) return [];
  const variantes = await supabaseErp.from('product_variants').select('id, product_id').in('id', [...new Set(vivos.map((l) => l.variant_id))]);
  if (variantes.error) falla(variantes.error);
  const productos = await supabaseErp.from('products').select('id, name').in('id', [...new Set(variantes.data.map((v) => v.product_id))]);
  if (productos.error) falla(productos.error);
  const productoDe = new Map(variantes.data.map((v) => [v.id, v.product_id]));
  const nombre = new Map(productos.data.map((p) => [p.id, p.name]));
  return vivos.map((l) => {
    const productoId = productoDe.get(l.variant_id) ?? '';
    return { productoId, producto: nombre.get(productoId) ?? 'Producto', vence: l.expiry_date ?? hasta, cantidad: existencia.get(l.id) ?? 0 };
  });
}

export async function cargarCalendario(companyId: string, rango: RangoCalendario, tipos: readonly TipoCalendario[]): Promise<DatosCalendario> {
  const ve = (...t: TipoCalendario[]) => t.some((x) => tipos.includes(x));
  const proveedores = ve('llega', 'pedir', 'pagar') ? listarProveedores(companyId) : Promise.resolve([]);
  const nada = CALENDARIO_VACIO;
  const [p, v, o, g, c, l, fijos] = await Promise.all([
    proveedores,
    ve('pedir') ? visitas(companyId) : nada.visitas,
    ve('llega', 'pedir', 'pagar') ? pedidos(companyId, rango, ve('pagar')) : nada.pedidos,
    ve('pagar') ? pagos(companyId, rango.hasta, proveedores) : nada.pagos,
    ve('cobrar') ? cobros(companyId, rango.hasta) : nada.cobros,
    ve('vence') ? lotes(companyId, rango.hasta) : nada.lotes,
    ve('pagar') ? listarFijosPorPagar(companyId, rango.hasta) : [],
  ]);
  // Las listas se filtran aquí: sin «pedir» no salen visitas, sin «llega» no salen entregas.
  return {
    proveedores: ve('pedir') ? p : p.map((x) => ({ ...x, pedido: { ...x.pedido, dias: [] } })), visitas: v,
    pedidos: ve('llega') ? o : o.map((x) => ({ ...x, abierto: false })), pagos: g, cobros: c, lotes: l, fijos,
  };
}
