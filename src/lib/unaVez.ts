/**
 * unaVez.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Si varias partes de la pantalla piden lo mismo a la vez, se
 *            consulta una sola vez y todas reciben la misma respuesta.
 *
 * POR QUÉ EXISTE: Al abrir el Dashboard se preguntaba varias veces quién es
 *            la persona, y en fila: más de un segundo perdido (28-dic-2026).
 *            No guarda nada: al terminar, el siguiente pedido es nuevo.
 *
 * USADO EN:   hooks/useAuth.ts, services/erp/panelService.ts, services/erp/guiaService.ts
 * ---------------------------------------------------------------
 */
const enCurso = new Map<string, Promise<unknown>>();

export function unaVez<T>(clave: string, cargar: () => Promise<T>): Promise<T> {
  const previa = enCurso.get(clave);
  // La clave identifica la consulta: quien la comparte espera el mismo tipo.
  if (previa) return previa as Promise<T>;
  const nueva = cargar().finally(() => enCurso.delete(clave));
  enCurso.set(clave, nueva);
  return nueva;
}
