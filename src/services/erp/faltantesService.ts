/**
 * faltantesService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Resolver lo que no llegó, deshacerlo, y ver y usar el saldo a favor.
 *
 * POR QUÉ EXISTE: Única capa que habla con las funciones de 61_faltantes_proveedor.sql. Sin ellas, la
 *            lista llega vacía y la app sigue igual.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, zod
 * USADO EN:   hooks/useFaltantes.ts, components/erp/compras/faltantes/*
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import type { FaltanteResuelto } from '@/types/faltantes';
import type { Json } from '@/types/supabaseErp';

// PostgREST: la función no existe todavía en la base.
const SIN_FUNCION = 'PGRST202';

const filas = z.array(z.object({
  id: z.string(), pedido: z.string().nullable(), proveedor_id: z.string(), como: z.enum(['descuento', 'dinero', 'perdida']),
  monto: z.coerce.number(), disponible: z.coerce.number(), nota: z.string().nullable(), motivo: z.string(), fecha: z.string(),
  anulado: z.boolean(), cuenta: z.string().nullable(), resolvio: z.string().nullable(), se_puede_deshacer: z.boolean(),
}).transform((f): FaltanteResuelto => ({
  id: f.id, pedido: f.pedido ?? '', proveedorId: f.proveedor_id, como: f.como, monto: f.monto, disponible: f.disponible, nota: f.nota,
  motivo: f.motivo, fecha: f.fecha, anulado: f.anulado, cuenta: f.cuenta, resolvio: f.resolvio, sePuedeDeshacer: f.se_puede_deshacer,
})));

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

export async function listarFaltantes(companyId: string): Promise<FaltanteResuelto[]> {
  const { data, error } = await supabaseErp.rpc('supplier_shortages', { p_company: companyId });
  if (error?.code === SIN_FUNCION) return [];
  if (error) falla(error, 'No fue posible cargar el saldo a favor.');
  const leidas = filas.safeParse(data);
  if (!leidas.success) falla(leidas.error, 'No fue posible cargar el saldo a favor.');
  return leidas.data;
}

// p_payload como lo arma lib/faltantes.ts. Devuelve el id de lo resuelto.
export async function resolverFaltante(companyId: string, clave: string, payload: Json): Promise<string> {
  const { data, error } = await supabaseErp.rpc('settle_purchase_shortage', { p_company: companyId, p_key: clave, p_payload: payload });
  if (error) falla(error, 'No fue posible guardar los faltantes.');
  return data;
}

export async function deshacerFaltante(companyId: string, id: string, motivo: string): Promise<void> {
  const { error } = await supabaseErp.rpc('void_purchase_shortage', { p_company: companyId, p_shortage: id, p_reason: motivo });
  if (error) falla(error, 'No fue posible deshacerlo.');
}

export async function usarSaldo(companyId: string, clave: string, compraId: string, monto: number): Promise<void> {
  const { error } = await supabaseErp.rpc('apply_supplier_credit', {
    p_company: companyId, p_key: clave, p_payload: { invoice_id: compraId, amount: monto.toFixed(2) },
  });
  if (error) falla(error, 'No fue posible usar el saldo a favor.');
}
