/**
 * Pestanas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los identificadores que unen cada sección de una ficha con su panel.
 *
 * POR QUÉ EXISTE: El lector de pantalla necesita que el botón y su contenido se
 *            nombren igual (NavFicha.tsx pinta los botones, MarcoFicha.tsx el panel).
 *
 * DEPENDE DE: nada
 * USADO EN:   ficha/NavFicha.tsx, ficha/MarcoFicha.tsx
 * ---------------------------------------------------------------
 */
export const idTabFicha = (p: string) => `tab-ficha-${p}`;
export const ID_PANEL_FICHA = 'panel-ficha';
