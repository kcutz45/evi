/**
 * historialClienteService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Trae las ventas confirmadas de un cliente entre dos fechas, con sus renglones.
 *
 * POR QUÉ EXISTE: La base ya las entrega a quien ve la caja (35_cierre_a_ciegas.sql); a un cajero solo le da las de su turno.
 *
 * DEPENDE DE:lib/supabaseErp.ts, lib/erpErrores.ts, types/historialCompras.ts
 * USADO EN:  hooks/useComprasCliente.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import type { CompraHistorial } from '@/types/historialCompras';

// Supabase entrega como máximo 1000 renglones por consulta: se piden todas las páginas.
const POR_PAGINA = 1000;

const renglonSchema = z.object({
  id: z.string(), description: z.string(), presentation_id: z.string(), variant_id: z.string().nullable(),
  quantity: z.coerce.number(), line_total: z.coerce.number(),
  presentations: z.object({ name: z.string() }).nullable(),
});
const ventaSchema = z.object({
  id: z.string(), number: z.string().nullable(), business_date: z.string(),
  total: z.coerce.number(), amount_paid: z.coerce.number(), sale_lines: z.array(renglonSchema),
});

// La venta guarda «Galleta · Paquete»; la presentación ya se muestra junto a la cantidad.
function sinPresentacion(descripcion: string, presentacion: string): string {
  const final = ` · ${presentacion}`;
  return presentacion && descripcion.endsWith(final) ? descripcion.slice(0, -final.length) : descripcion;
}

function mapear(v: z.infer<typeof ventaSchema>): CompraHistorial {
  return {
    id: v.id, numero: v.number, fecha: v.business_date, total: v.total, pendiente: Math.max(0, v.total - v.amount_paid),
    renglones: v.sale_lines.map((l) => ({
      id: l.id, clave: `${l.variant_id ?? l.description}|${l.presentation_id}`, descripcion: sinPresentacion(l.description, l.presentations?.name ?? ''),
      presentacion: l.presentations?.name ?? '', cantidad: l.quantity, total: l.line_total,
    })),
  };
}

// De la más nueva a la más vieja.
export async function listarComprasCliente(companyId: string, clienteId: string, desde: string, hasta: string): Promise<CompraHistorial[]> {
  const compras: CompraHistorial[] = [];
  for (let inicio = 0; ; inicio += POR_PAGINA) {
    const { data, error } = await supabaseErp.from('sales')
      .select('id, number, business_date, total, amount_paid, sale_lines(id, description, presentation_id, variant_id, quantity, line_total, presentations(name))')
      .eq('company_id', companyId).eq('customer_id', clienteId).eq('status', 'confirmada')
      .gte('business_date', desde).lte('business_date', hasta)
      .order('business_date', { ascending: false }).order('number', { ascending: false }).order('id')
      .range(inicio, inicio + POR_PAGINA - 1);
    if (error) throw new Error(mensajeErp(error, 'No fue posible cargar las compras del cliente.'), { cause: error });
    compras.push(...z.array(ventaSchema).parse(data ?? []).map(mapear));
    if ((data ?? []).length < POR_PAGINA) return compras;
  }
}
