/**
 * listaExistenciasVisual.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Helpers puros para mostrar existencias por bodega con
 *            texto claro contra el mínimo y evitar duplicar el total
 *            en presentaciones.
 *
 * POR QUÉ EXISTE: Una barra sin texto no explica cuántas unidades faltan,
 *            y repetir «368 bolsas · 368 bolsa» ensucia la fila cuando el
 *            producto solo se mide en unidad base.
 *
 * DEPENDE DE: lib/catalogo.ts, lib/inventario.ts, lib/listaProductosVisual.ts, types/inventario.ts
 * USADO EN:   components/erp/inventario/*
 * ---------------------------------------------------------------
 */
import { enPlural } from '@/lib/catalogo';
import { enPresentaciones, nombreBase } from '@/lib/inventario';
import { normalizarTextoHay } from '@/lib/listaProductosVisual';
import type { Existencia } from '@/types/inventario';

export interface EstadoMinimoVisual {
  tono: 'gold' | 'mint' | 'neutral';
  etiqueta: string;
  detalle: string | null;
}

export interface TextoExistenciaUnico {
  principal: string;
  equivalencia: string | null;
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

// Devuelve la cantidad base y, aparte, su equivalencia solo cuando hay presentaciones mayores a 1 unidad.
export function textoExistenciaUnico(e: Existencia): TextoExistenciaUnico {
  const base = nombreBase(e.producto).toLowerCase();
  const principal = `${e.total.toLocaleString('en-US')} ${enPlural(e.total, base)}`;
  if (e.total <= 0) return { principal, equivalencia: null };

  const tieneMayoristas = e.producto.presentaciones.some((p) => p.factor > 1 && p.factor <= e.total);
  if (!tieneMayoristas) return { principal, equivalencia: null };

  const desglose = normalizarTextoHay(enPresentaciones(e.total, e.producto));
  if (!desglose) return { principal, equivalencia: null };
  if (desglose.toLowerCase() === principal.toLowerCase()) return { principal, equivalencia: null };
  return { principal, equivalencia: desglose };
}
