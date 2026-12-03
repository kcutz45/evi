/**
 * etiquetas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos de la impresión de etiquetas: el formato del papel
 *            y cada código que va en la cola con su cantidad.
 *
 * POR QUÉ EXISTE: Fase 2b (docs/ERP_APP.md, §4.17 del estudio).
 *
 * USADO EN:   hooks/useEtiquetas.ts, components/erp/etiquetas/*
 * ---------------------------------------------------------------
 */

// termica: rollo de 50 × 25 mm, una por etiqueta. hoja: carta con 3 columnas.
export type FormatoEtiqueta = 'termica' | 'hoja';

export const NOMBRE_FORMATO: Record<FormatoEtiqueta, string> = {
  termica: 'Térmica 50 × 25 mm',
  hoja: 'Hoja carta (3 columnas)',
};

export interface ItemEtiqueta {
  // id del código de barras: una fila por código en la cola.
  barcodeId: string;
  productoId: string;
  producto: string;
  presentacion: string;
  codigo: string;
  // Precio "desde 1" de la lista principal; null = sin precio.
  precio: number | null;
  cantidad: number;
}
