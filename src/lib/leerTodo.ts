/**
 * leerTodo.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lee una consulta completa por páginas. Supabase entrega como
 *            máximo 1,000 filas por consulta y no avisa que faltan.
 *
 * POR QUÉ EXISTE: Al subir productos desde Excel, un catálogo pasa de 1,000
 *            filas y la lista mostraría productos sin precio o sin código.
 *            La consulta debe ir ordenada por algo único (id).
 *
 * USADO EN:   services/erp/productoService.ts, inventarioService.ts, ventaService.ts
 * ---------------------------------------------------------------
 */
const POR_PAGINA = 1000;

interface Pagina<T> { data: T[] | null; error: { message: string } | null }

export async function leerTodo<T>(pagina: (desde: number, hasta: number) => PromiseLike<Pagina<T>>): Promise<{ data: T[]; error: Pagina<T>['error'] }> {
  const data: T[] = [];
  for (let desde = 0; ; desde += POR_PAGINA) {
    const r = await pagina(desde, desde + POR_PAGINA - 1);
    if (r.error) return { data: [], error: r.error };
    data.push(...(r.data ?? []));
    if ((r.data?.length ?? 0) < POR_PAGINA) return { data, error: null };
  }
}
