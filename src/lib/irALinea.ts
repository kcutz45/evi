/**
 * irALinea.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lleva la vista al renglón de un producto de la compra.
 *
 * POR QUÉ EXISTE: Lo que falta puede estar fuera de la pantalla (dueño, 29-dic-2026).
 *
 * DEPENDE DE: —
 * USADO EN:   FaltaTicket, PasoPuntoCompra
 * ---------------------------------------------------------------
 */
// enfocar: al tocar un pendiente. Al escanear no se quita el cursor del buscador.
export function irALinea(clave: string, enfocar = true) {
  const visible = [...document.querySelectorAll<HTMLElement>(`[data-linea="${clave}"]`)].find((e) => e.offsetParent !== null);
  visible?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (!enfocar || !visible) return;
  // Primero lo que está vacío: es lo que falta.
  const campos = [...visible.querySelectorAll<HTMLSelectElement | HTMLInputElement>('select, input')];
  (campos.find((c) => !c.value.trim()) ?? campos[0])?.focus({ preventScroll: true });
}
