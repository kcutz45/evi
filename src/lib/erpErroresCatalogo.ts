/**
 * erpErroresCatalogo.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Mensajes al agregar, corregir o quitar una presentación (51 y 52).
 *
 * POR QUÉ EXISTE: erpErrores.ts llegó al tope de líneas; se suman aquí.
 *
 * DEPENDE DE: —
 * USADO EN:   lib/erpErrores.ts
 * ---------------------------------------------------------------
 */
export const MENSAJES_CATALOGO: Record<string, string> = {
  PRESENTACION_BASE: 'Es la unidad base del producto: no se puede eliminar.',
  PRESENTACION_EN_COMBO: 'Forma parte de «{detalle}». Termine primero ese combo o promoción.',
  PRESENTACION_EN_PEDIDO: 'Está en el pedido {detalle}. Recíbalo o ciérrelo primero.',
  PRESENTACION_REPETIDA: 'Ya hay una presentación «{detalle}» en este producto.',
  PRESENTACION_BASE_CONTENIDO: 'Es la unidad base del producto: siempre contiene 1.',
  FORMATO_INVALIDO: 'Revise el formato: hasta 6 letras o números y de 3 a 8 dígitos.',
  CONTENIDO_INVALIDO: 'Ingrese cuántas unidades contiene, mayor que 0.',
};
