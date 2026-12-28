/**
 * panelGadgets.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos de la muestra «En ruta seguimiento».
 *
 * POR QUÉ EXISTE: Los usa /muestra-panel. El acomodo del Dashboard pasó a
 *            lib/widgetsPanel.ts (28-dic-2026).
 *
 * DEPENDE DE: —
 * USADO EN:   components/erp/panel/MuestraEnRutaSeguimiento.tsx, app/(erp)/muestra-panel/*
 * ---------------------------------------------------------------
 */
// Tipos temporales usados únicamente por MuestraEnRutaSeguimiento.tsx en /muestra-panel.
export type EstadoLlamadaRuta = 'sin_llamar' | 'ya_llame' | 'viene_bien' | 'con_problema';

export interface PedidoSeguimientoMuestra {
  id: string;
  numero: string;
  proveedor: string;
  telefono: string | null;
  fechaTexto: string;
  atrasado: boolean;
  resumenProductos: string;
  total: number;
  estadoLlamada: EstadoLlamadaRuta;
}

export const TEXTO_SEGUIMIENTO_RUTA: Record<EstadoLlamadaRuta, { label: string; tono: 'neutral' | 'primary' | 'mint' | 'gold' }> = {
  sin_llamar: { label: 'Sin revisar', tono: 'neutral' },
  ya_llame: { label: 'Ya llamé', tono: 'primary' },
  viene_bien: { label: 'Viene bien', tono: 'mint' },
  con_problema: { label: 'Con problema', tono: 'gold' },
};
