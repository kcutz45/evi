/**
 * visitadorService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Leer, guardar y archivar los visitadores de un proveedor.
 *
 * POR QUÉ EXISTE: Única capa que habla con supplier_visitors (50_visitadores.sql).
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/visitadores.ts
 * USADO EN:   hooks/useVisitadores.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import { aVisitador } from '@/lib/visitadores';
import type { FormaVisitador, Visitador } from '@/types/visitadores';

const COLUMNAS = 'id, company_id, supplier_id, name, phone, product_line, visit_days, archived';
// La tabla no existe todavía en la base (PostgREST y Postgres).
const SIN_TABLA = ['PGRST205', '42P01'];

function falla(error: { code?: string }, texto: string): never {
  if (error.code && SIN_TABLA.includes(error.code)) {
    throw new Error('Los visitadores necesitan la actualización 50 de la base de datos.', { cause: error });
  }
  throw new Error(mensajeErp(error, texto), { cause: error });
}

export async function listarVisitadores(companyId: string, proveedorId: string): Promise<Visitador[]> {
  const { data, error } = await supabaseErp.from('supplier_visitors').select(COLUMNAS)
    .eq('company_id', companyId).eq('supplier_id', proveedorId).eq('archived', false).order('name');
  if (error) falla(error, 'No fue posible cargar los visitadores.');
  return data.map(aVisitador);
}

// id null = nuevo.
export async function guardarVisitador(companyId: string, proveedorId: string, id: string | null, f: FormaVisitador): Promise<void> {
  const fila = { name: f.nombre, phone: f.telefono || null, product_line: f.linea || null, visit_days: f.dias };
  const consulta = id
    ? supabaseErp.from('supplier_visitors').update(fila).eq('id', id).eq('company_id', companyId)
    : supabaseErp.from('supplier_visitors').insert({ company_id: companyId, supplier_id: proveedorId, ...fila });
  // single(): sin permiso la base no cambia ninguna fila y así se nota.
  const { error } = await consulta.select('id').single();
  if (error) falla(error, 'No fue posible guardar el visitador.');
}

export async function archivarVisitador(companyId: string, id: string): Promise<void> {
  const { error } = await supabaseErp.from('supplier_visitors').update({ archived: true })
    .eq('id', id).eq('company_id', companyId).select('id').single();
  if (error) falla(error, 'No fue posible quitar el visitador.');
}
