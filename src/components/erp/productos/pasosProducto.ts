/**
 * pasosProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los 4 pasos de "Nuevo producto": título, ayuda y el texto
 *            del botón que lleva a cada uno ("Seguir a precios").
 *
 * POR QUÉ EXISTE: El riel, la barra de acciones y el asistente leen la
 *            misma lista; el orden coincide con useNuevoProducto.
 *
 * USADO EN:   components/erp/productos/RielPasos.tsx, AsistenteProducto.tsx
 * ---------------------------------------------------------------
 */

export interface PasoAsistente {
  titulo: string;
  ayuda: string;
  // Texto del botón que lleva a este paso desde el anterior.
  ir: string;
}

export const PASOS_PRODUCTO: PasoAsistente[] = [
  { titulo: 'Qué es', ayuda: 'Nombre, tipo y unidad', ir: '' },
  { titulo: 'Presentaciones', ayuda: 'Unidad, caja, fardo y sus códigos', ir: 'Seguir a presentaciones' },
  { titulo: 'Precio', ayuda: 'Lista Público', ir: 'Seguir a precios' },
  { titulo: 'Revisar', ayuda: 'Confirmá y queda listo', ir: 'Revisar' },
];
