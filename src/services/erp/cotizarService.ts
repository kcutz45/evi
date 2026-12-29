/**
 * cotizarService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Leer la lista del día, anotar lo que queda por cotizar y quitarlo.
 *
 * POR QUÉ EXISTE: Única capa que habla con 62_cotizar_despues.sql. Sin esas funciones devuelve null y la
 *            compra sigue igual que antes.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, zod
 * USADO EN:   hooks/useCotizar.ts
 * ---------------------------------------------------------------
 */

import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import type { Cotizacion } from '@/types/cotizar';
import type { Json } from '@/types/supabaseErp';

// PostgREST: la función no existe todavía en la base.
const SIN_FUNCION = 'PGRST202';

const filas = z.array(z.object({
  id: z.string(), variante_id: z.string(), presentacion_id: z.string(), cantidad: z.coerce.number(), desde: z.string(),
  costos: z.array(z.object({ proveedor_id: z.string(), proveedor: z.string(), costo: z.coerce.number() })),
}).transform((f): Cotizacion => ({
  id: f.id, varianteId: f.variante_id, presentacionId: f.presentacion_id, cantidad: f.cantidad, desde: f.desde,
  costos: f.costos.map((c) => ({ proveedorId: c.proveedor_id, proveedor: c.proveedor, costo: c.costo })),
})));

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

export async function listarCotizaciones(companyId: string): Promise<Cotizacion[] | null> {
  const { data, error } = await supabaseErp.rpc('quote_later_list', { p_company: companyId });
  if (error?.code === SIN_FUNCION) return null;
  if (error) falla(error, 'No fue posible cargar la lista del día.');
  const leidas = filas.safeParse(data);
  if (!leidas.success) falla(leidas.error, 'No fue posible cargar la lista del día.');
  return leidas.data;
}

// items como los arma lib/cotizar.ts. proveedorId null: todavía no se le preguntó a nadie.
export async function anotarCotizacion(companyId: string, proveedorId: string | null, items: Json): Promise<void> {
  const { error } = await supabaseErp.rpc('quote_later', { p_company: companyId, p_supplier: proveedorId, p_items: items });
  if (error) falla(error, 'No fue posible dejarlo para cotizar.');
}

export async function quitarCotizacion(companyId: string, id: string): Promise<void> {
  const { error } = await supabaseErp.rpc('quote_later_remove', { p_company: companyId, p_quote: id });
  if (error) falla(error, 'No fue posible quitarlo de la lista.');
}
