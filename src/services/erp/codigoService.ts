/**
 * codigoService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Agregar un código de barras a una presentación (el del
 *            fabricante o uno interno), quitarlo y registrar las
 *            etiquetas que se mandan a imprimir.
 *
 * POR QUÉ EXISTE: Única capa que habla con las RPC de
 *            18_rpc_codigos_etiquetas.sql.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts
 * USADO EN:   hooks/useFichaProducto.ts, hooks/useEtiquetas.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

// codigo null = que EVI genere uno interno (EV000001). Devuelve el código.
export async function agregarCodigo(companyId: string, presentacionId: string, codigo: string | null): Promise<string> {
  const { data, error } = await supabaseErp.rpc('add_barcode', {
    p_company: companyId, p_presentation: presentacionId, p_code: codigo,
  });
  if (error) falla(error, 'No fue posible agregar el código.');
  return data;
}

export async function quitarCodigo(companyId: string, barcodeId: string): Promise<void> {
  const { error } = await supabaseErp.rpc('remove_barcode', { p_company: companyId, p_barcode: barcodeId });
  if (error) falla(error, 'No fue posible quitar el código.');
}

export async function registrarEtiquetas(companyId: string, items: { barcodeId: string; cantidad: number }[]): Promise<number> {
  const { data, error } = await supabaseErp.rpc('record_labels', {
    p_company: companyId,
    p_items: items.map((i) => ({ barcode_id: i.barcodeId, quantity: i.cantidad })),
  });
  if (error) falla(error, 'No fue posible registrar las etiquetas.');
  return data;
}
