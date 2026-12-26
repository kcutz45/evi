/**
 * listaExistenciasVisual.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El estado de una existencia contra su mínimo, con texto claro.
 *
 * POR QUÉ EXISTE: Una barra sin texto no explica cuántas unidades faltan.
 *
 * DEPENDE DE: types/inventario.ts
 * USADO EN:   components/erp/inventario/*
 * ---------------------------------------------------------------
 */
import type { Existencia } from '@/types/inventario';

export interface EstadoMinimoVisual {
  tono: 'gold' | 'mint' | 'neutral';
  etiqueta: string;
  detalle: string | null;
}

export function estadoMinimo(e: Existencia): EstadoMinimoVisual {
  const min = e.producto.minimo;
  if (e.total <= 0) {
    return min > 0
      ? { tono: 'gold', etiqueta: 'Agotado', detalle: `Mín. ${min.toLocaleString('en-US')}` }
      : { tono: 'neutral', etiqueta: 'Agotado', detalle: 'Sin mínimo' };
  }
  if (e.bajo && min > 0) {
    const faltan = Math.max(1, Math.ceil(min - e.total));
    return { tono: 'gold', etiqueta: `Bajo: faltan ${faltan.toLocaleString('en-US')}`, detalle: `Mín. ${min.toLocaleString('en-US')}` };
  }
  if (min > 0) {
    return { tono: 'mint', etiqueta: 'Al día', detalle: `Mín. ${min.toLocaleString('en-US')}` };
  }
  return { tono: 'neutral', etiqueta: 'Sin mínimo', detalle: null };
}
