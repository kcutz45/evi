/**
 * comboService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Combos: listarlos, crearlos o cambiarlos, activarlos o
 *            pausarlos, sumar regalos al cupo y traer los que se pueden
 *            vender ahora.
 *
 * POR QUÉ EXISTE: Única capa que habla con las RPC de 33_combos.sql. La
 *            base valida todo (topes, cupo, productos); aquí solo se
 *            llama, se valida la forma y se traduce el error.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/comboSchemas.ts
 * USADO EN:   hooks/useCombos.ts, hooks/useCombosVenta.ts
 * ---------------------------------------------------------------
 */
import { combosSchema, combosVentaSchema, type Combo, type ComboNuevo, type CombosVenta } from '@/lib/comboSchemas';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

export async function listarCombos(companyId: string): Promise<Combo[]> {
  const { data, error } = await supabaseErp.rpc('list_combos', { p_company: companyId });
  if (error) falla(error, 'No fue posible cargar los combos.');
  const r = combosSchema.safeParse(data);
  if (!r.success) throw new Error('Los combos llegaron incompletos. Vuelva a intentar.', { cause: r.error });
  return r.data;
}

// id null = combo nuevo (queda en borrador hasta activarlo).
export async function guardarCombo(companyId: string, id: string | null, c: ComboNuevo): Promise<string> {
  const { data, error } = await supabaseErp.rpc('save_combo', {
    p_company: companyId, p_promotion: id,
    p_payload: {
      name: c.nombre, mode: c.modo, buy_qty: c.paga,
      ...(c.modo === 'regalo' ? { gift_qty: c.regalo, gift_stock: c.cupoRegalos } : { price: c.precio }),
      max_uses: c.topeTotal, max_per_sale: c.topeVenta,
      items: c.items.map((i) => ({ presentation_id: i.presentacionId, variant_id: i.varianteId, role: i.rol })),
    },
  });
  if (error) falla(error, 'No fue posible guardar el combo.');
  return data;
}

export async function cambiarEstadoCombo(companyId: string, id: string, estado: 'activa' | 'pausada' | 'terminada'): Promise<void> {
  const { error } = await supabaseErp.rpc('set_combo_status', { p_company: companyId, p_promotion: id, p_status: estado });
  if (error) falla(error, 'No fue posible cambiar el combo.');
}

// «Llegaron 18 docenas bonificadas»: +18. Para corregir, negativo.
export async function ajustarCupo(companyId: string, id: string, delta: number): Promise<number> {
  const { data, error } = await supabaseErp.rpc('adjust_combo_gifts', { p_company: companyId, p_promotion: id, p_delta: delta });
  if (error) falla(error, 'No fue posible cambiar el cupo de regalos.');
  return data;
}

// Los combos activos hoy con cupo, y sus productos con existencia (como pos_search).
export async function combosParaVender(companyId: string, cajaId: string, listaId?: string): Promise<CombosVenta> {
  const { data, error } = await supabaseErp.rpc('pos_combos', { p_company: companyId, p_register: cajaId, p_price_list: listaId });
  if (error) falla(error, 'No fue posible cargar los combos.');
  const r = combosVentaSchema.safeParse(data);
  if (!r.success) throw new Error('Los combos llegaron incompletos. Vuelva a intentar.', { cause: r.error });
  return r.data;
}
