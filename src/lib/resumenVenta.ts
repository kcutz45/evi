/**
 * resumenVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Construye el resumen agrupado por producto madre y
 *            presentación (más el texto listo para copiar/WhatsApp) con
 *            combos, sabores listados uno por línea y total de unidades.
 *
 * POR QUÉ EXISTE: Agrupar con porPresentacion evita repetir 3 veces el
 *            mismo producto madre («12 Unidad · Golosina Q1» con sus
 *            sabores indentados debajo y el subtotal a la derecha).
 *
 * DEPENDE DE: lib/constants.ts, lib/formatCurrency.ts, lib/lineasMadre.ts,
 *             lib/ticketCombo.ts, lib/ticketMadre.ts
 * USADO EN:   components/erp/vender/MiniResumenVenta.tsx,
 *             components/erp/vender/HojaResumenVenta.tsx
 * ---------------------------------------------------------------
 */

import { CENTAVOS } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatCurrency';
import { porPresentacion, type LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import type { GrupoCombo, LineaCombo } from '@/lib/ticketCombo';
import { cantidadConUnidad, lineaVendida, precioConUnidad, saborVendido, type PresentacionVendida } from '@/lib/textoVenta';
import { varianteDe } from '@/lib/ticketMadre';

export interface ItemResumen {
  id: string;
  tipo: 'combo' | 'producto';
  titulo: string;
  subtitulo: string;
  // Cuánto cuesta cada una, para el ticket impreso. Un combo no lo lleva.
  precio?: string;
  detalles: string[];
  monto: number | null;
  unidades: number;
}

export interface ResumenPedido {
  items: ItemResumen[];
  totalUnidades: number;
}

function listaSabores(p: ProductoMadre, sabores: Record<string, number>, pres: PresentacionVendida): string[] {
  if (p.variantes.length <= 1) return [];
  return Object.entries(sabores)
    .filter(([, u]) => u > 0)
    .sort(([, a], [, b]) => b - a)
    .map(([id, u]) => saborVendido(u, pres, varianteDe(p, id)?.nombre ?? 'Sabor'));
}

function textoRolCombo(lineas: LineaCombo[], rol: 'paga' | 'regalo'): string | null {
  const delRol = lineas.filter((l) => l.rol === rol);
  if (delRol.length === 0) return null;
  const partes = delRol.flatMap((l) =>
    Object.entries(l.componentes).map(([vid, bods]) => {
      const u = Object.values(bods).reduce((a, n) => a + n, 0);
      const nombre = l.producto.variantes.length > 1 ? varianteDe(l.producto, vid)?.nombre ?? l.producto.nombre : l.producto.nombre;
      return saborVendido(u, l.presentacion, nombre);
    }),
  );
  return partes.length > 0 ? `${rol === 'paga' ? 'Pagadas' : 'Regalo'}: ${partes.join(', ')}` : null;
}

function itemDeCombo(g: GrupoCombo): ItemResumen {
  const { instancia, lineas, centavos } = g;
  const detalles = [textoRolCombo(lineas, 'paga'), textoRolCombo(lineas, 'regalo')].filter((x): x is string => x !== null);
  const unidades = lineas.reduce((a, l) => a + l.cantidad * l.presentacion.factor, 0);
  return {
    id: `combo-${instancia.no}`,
    tipo: 'combo',
    titulo: `${instancia.veces} u de ${instancia.combo.nombre}`,
    subtitulo: `${unidades.toLocaleString('en-US')} u`,
    detalles,
    monto: centavos / CENTAVOS,
    unidades,
  };
}

function itemDeLinea(producto: ProductoMadre, l: LineaCobro, idx: number): ItemResumen {
  const unidades = l.cantidad * l.presentacion.factor;
  const precio = l.precio === null ? 'Sin precio' : precioConUnidad(l.precio, l.presentacion);
  const base = producto.presentaciones.find((x) => x.factor === 1) ?? { nombre: 'Unidad', factor: 1 };
  return {
    id: `prod-${producto.productoId}-${l.presentacion.id}-${idx}`,
    tipo: 'producto',
    titulo: lineaVendida(l.cantidad, l.presentacion, producto.nombre),
    subtitulo: l.presentacion.factor === 1 ? precio : `${cantidadConUnidad(unidades, base)} · ${precio}`,
    precio,
    detalles: listaSabores(producto, l.sabores, l.presentacion),
    monto: l.precio === null ? null : l.centavos / CENTAVOS,
    unidades,
  };
}

export function construirResumen(
  grupos: { producto: ProductoMadre; lineas: LineaCobro[] }[],
  combos: GrupoCombo[],
): ResumenPedido {
  const items: ItemResumen[] = [
    ...combos.map(itemDeCombo),
    ...grupos.flatMap((g) => porPresentacion(g.lineas).map((l, idx) => itemDeLinea(g.producto, l, idx))),
  ];
  const totalUnidades = items.reduce((a, it) => a + it.unidades, 0);
  return { items, totalUnidades };
}

export function textoParaCopiar(resumen: ResumenPedido, total: number): string {
  const lineas = ['Resumen de pedido:'];
  for (const it of resumen.items) {
    const monto = it.monto !== null ? formatCurrency(it.monto) : 'Sin precio';
    lineas.push(`• ${it.titulo} — ${monto}`);
    for (const d of it.detalles) lineas.push(`  - ${d}`);
  }
  lineas.push(`Total (${resumen.totalUnidades.toLocaleString('en-US')} u): ${formatCurrency(total)}`);
  return lineas.join('\n');
}
