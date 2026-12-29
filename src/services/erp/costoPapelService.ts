/**
 * costoPapelService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La última compra de cada variante: a quién, cuándo y a
 *            qué costo por unidad base tal como venía en el comprobante.
 *
 * POR QUÉ EXISTE: Antes del SQL 65 la base guardaba el costo de las compras
 *            a régimen general SIN IVA, y el de pequeño contribuyente o del
 *            inventario inicial tal como se escribió. Sugerir «promedio
 *            × 1.12» le sumaba IVA dos veces a lo que ya lo traía
 *            (COCA JUMBO: Q93.29 cuando se compró a Q83.29).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/recepcion.ts
 * USADO EN:   hooks/useCostoPapel.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { hoyGT } from '@/lib/dates';
import { mensajeErp } from '@/lib/erpErrores';
import { factorGuardado } from '@/lib/recepcion';
import { supabaseErp } from '@/lib/supabaseErp';

// Las compras más recientes que se miran: alcanza para el surtido de una tienda.
const ULTIMAS_COMPRAS = 300;

export interface UltimaCompra {
  costo: number;
  proveedorId: string | null;
  proveedor: string | null;
  fecha: string;
}

// Además, cuánto se le ha comprado (unidades base y dinero): de ahí sale el promedio.
export interface CostoProveedor extends UltimaCompra { unidades: number; gastado: number }

const proveedorSchema = z.object({ name: z.string(), tax_regime: z.string() });
const compraSchema = z.object({
  id: z.string(), supplier_id: z.string().nullable(), confirmed_at: z.string().nullable(),
  suppliers: z.union([proveedorSchema, z.array(proveedorSchema)]).nullable(),
});
const lineaSchema = z.object({ receipt_id: z.string(), variant_id: z.string(), unit_cost: z.coerce.number(), factor: z.coerce.number(), quantity: z.coerce.number(), cost_as_paid: z.boolean() });
type Compra = z.infer<typeof compraSchema>;

const proveedorDe = (s: Compra['suppliers']) => (Array.isArray(s) ? s[0] : s) ?? null;

function falla(error: unknown): never {
  throw new Error(mensajeErp(error, 'No fue posible traer las últimas compras.'), { cause: error });
}

// Supabase entrega hasta 1000 renglones por consulta: 300 compras pueden pasar de eso.
const POR_PAGINA = 1000;

async function lineasDe(ids: string[]) {
  const porCompra = new Map<string, z.infer<typeof lineaSchema>[]>();
  for (let inicio = 0; ; inicio += POR_PAGINA) {
    const { data, error } = await supabaseErp.from('purchase_receipt_lines').select('receipt_id, variant_id, unit_cost, factor, quantity, cost_as_paid')
      .in('receipt_id', ids).eq('is_bonus', false).order('id').range(inicio, inicio + POR_PAGINA - 1);
    if (error) falla(error);
    for (const l of z.array(lineaSchema).parse(data ?? [])) porCompra.set(l.receipt_id, [...(porCompra.get(l.receipt_id) ?? []), l]);
    if ((data ?? []).length < POR_PAGINA) return porCompra;
  }
}

// Cada costo pagado por variante, de la compra más nueva a la más vieja.
// Lo anterior al SQL 65 sin proveedor se guardó sin IVA, igual que régimen general (separaIva).
async function costosPagados(companyId: string): Promise<{ varianteId: string; unidades: number; compra: UltimaCompra }[]> {
  const compras = await supabaseErp.from('purchase_receipts').select('id, supplier_id, confirmed_at, suppliers(name, tax_regime)')
    .eq('company_id', companyId).eq('status', 'confirmada').order('confirmed_at', { ascending: false }).limit(ULTIMAS_COMPRAS);
  if (compras.error) falla(compras.error);
  const lista = z.array(compraSchema).parse(compras.data ?? []);
  if (lista.length === 0) return [];
  const porCompra = await lineasDe(lista.map((c) => c.id));
  return lista.flatMap((c) => {
    const prov = proveedorDe(c.suppliers);
    const general = !prov || prov.tax_regime === 'general';
    const fecha = c.confirmed_at ? hoyGT(new Date(c.confirmed_at)) : '';
    return (porCompra.get(c.id) ?? []).filter((l) => l.unit_cost > 0).map((l) => ({
      varianteId: l.variant_id, unidades: l.quantity * l.factor,
      compra: { costo: (l.unit_cost * factorGuardado(general, l.cost_as_paid)) / l.factor, proveedorId: c.supplier_id, proveedor: prov?.name ?? null, fecha },
    }));
  });
}

// variante → su última compra confirmada.
export async function cargarUltimasCompras(companyId: string): Promise<Map<string, UltimaCompra>> {
  const ultima = new Map<string, UltimaCompra>();
  for (const { varianteId, compra } of await costosPagados(companyId)) if (!ultima.has(varianteId)) ultima.set(varianteId, compra);
  return ultima;
}

// variante → la última compra a cada proveedor.
export async function cargarCostosPorProveedor(companyId: string): Promise<Map<string, CostoProveedor[]>> {
  const mapa = new Map<string, CostoProveedor[]>();
  for (const { varianteId, unidades, compra } of await costosPagados(companyId)) {
    const lista = mapa.get(varianteId) ?? [];
    const gastado = compra.costo * unidades;
    const ya = lista.find((c) => c.proveedorId === compra.proveedorId);
    if (ya) { ya.unidades += unidades; ya.gastado += gastado; } else mapa.set(varianteId, [...lista, { ...compra, unidades, gastado }]);
  }
  return mapa;
}
