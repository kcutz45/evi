/**
 * ubicaciones.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas de las bodegas y tiendas: el código interno que pide la
 *            base y qué revisar en el nombre.
 *
 * POR QUÉ EXISTE: La base exige un código de letras y números único por
 *            empresa; la persona solo escribe el nombre.
 *
 * DEPENDE DE: nada
 * USADO EN:   services/erp/inventarioService.ts, hooks/useUbicaciones.ts
 * ---------------------------------------------------------------
 */
const LARGO_CODIGO = 20;
export const LARGO_NOMBRE_UBICACION = 40;

// «Bodega Zona 11» → BODEGA-ZONA-11
export function codigoUbicacion(nombre: string): string {
  const limpio = nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '-');
  return limpio.slice(0, LARGO_CODIGO).replace(/^-+|-+$/g, '') || 'UBICACION';
}

export function errorNombreUbicacion(nombre: string, otros: string[]): string | null {
  const n = nombre.trim().toLowerCase();
  if (n.length < 2) return 'Ingrese un nombre.';
  return otros.some((o) => o.trim().toLowerCase() === n) ? 'Ya existe una con ese nombre.' : null;
}
