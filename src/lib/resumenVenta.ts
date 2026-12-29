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
import type { ProductoMadre, Ubicacion } from '@/lib/madreSchemas';
import { salidasDe, textoTomarDe, type Salida } from '@/lib/tomarDe';
import type { GrupoCombo, LineaCombo } from '@/lib/ticketCombo';
import { cantidadConUnidad, lineaVendida, precioConUnidad, renglonVendido, saborVendido, type PresentacionVendida, type RenglonVenta } from '@/lib/textoVenta';
import { varianteDe } from '@/lib/ticketMadre';

export interface ItemResumen {
  id: string;
  tipo: 'combo' | 'producto';
  titulo: string;
  subtitulo: string;
  // Cuánto cuesta cada una, para el ticket impreso. Un combo no lo lleva.
  precio?: string;
  detalles: string[];
  // Varias presentaciones o precios: cada una en su renglón y con su monto.
  renglones?: RenglonVenta[];
  // De qué bodega o tienda se toma; solo si se vende desde varias.
  tomar?: string;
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

function tomarDe(p: ProductoMadre, salidas: Salida[], ubicaciones: Ubicacion[]) {
  const base = p.presentaciones.find((x) => x.factor === 1) ?? { nombre: 'Unidad', factor: 1 };
  return textoTomarDe(salidas, ubicaciones, { cantidad: (n) => cantidadConUnidad(n, base), sabor: (id) => varianteDe(p, id)?.nombre ?? p.nombre });
}

// Un combo lleva varios productos: cada uno dice su lugar.
function tomarCombo(lineas: LineaCombo[], ubicaciones: Ubicacion[]): string | undefined {
  const porProducto = new Map<string, { p: ProductoMadre; salidas: Salida[] }>();
  for (const l of lineas) {
    const ya = porProducto.get(l.producto.productoId) ?? { p: l.producto, salidas: [] };
    ya.salidas.push(...salidasDeLineas([l]));
    porProducto.set(l.producto.productoId, ya);
  }
  const textos = [...porProducto.values()].map((x) => ({ nombre: x.p.nombre, texto: tomarDe(x.p, x.salidas, ubicaciones) }));
  if (new Set(textos.map((x) => x.texto)).size === 1) return textos[0]?.texto;
  return textos.flatMap((x) => (x.texto ? [`${x.nombre}: ${x.texto.charAt(0).toLowerCase()}${x.texto.slice(1)}`] : [])).join('. ') || undefined;
}

function itemDeCombo(g: GrupoCombo, ubicaciones: Ubicacion[]): ItemResumen {
  const { instancia, lineas, centavos } = g;
  const detalles = [textoRolCombo(lineas, 'paga'), textoRolCombo(lineas, 'regalo')].filter((x): x is string => x !== null);
  const unidades = lineas.reduce((a, l) => a + l.cantidad * l.presentacion.factor, 0);
  return {
    id: `combo-${instancia.no}`,
    tipo: 'combo',
    titulo: `${instancia.veces} u de ${instancia.combo.nombre}`,
    subtitulo: `${unidades.toLocaleString('en-US')} u`,
    detalles, tomar: tomarCombo(lineas, ubicaciones),
    monto: centavos / CENTAVOS,
    unidades,
  };
}

// Lo que el cliente consume aparte se dice, para que no se confunda con el pedido.
const marca = (l: LineaCobro) => (l.trato === 'aparte' ? ' · aparte' : '');

function itemDeLinea(producto: ProductoMadre, l: LineaCobro, idx: number): ItemResumen {
  const unidades = l.cantidad * l.presentacion.factor;
  const precio = `${l.precio === null ? 'Sin precio' : precioConUnidad(l.precio, l.presentacion)}${marca(l)}`;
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

// Cada presentación o precio distinto del mismo producto, en su renglón.
function renglonDe(producto: ProductoMadre, l: LineaCobro): RenglonVenta {
  const sabores = Object.keys(l.sabores).filter((id) => (l.sabores[id] ?? 0) > 0);
  const unico = producto.variantes.length > 1 && sabores.length === 1 && sabores[0] ? varianteDe(producto, sabores[0])?.nombre ?? null : null;
  const r = renglonVendido(l.cantidad, l.presentacion, l.precio, l.centavos / CENTAVOS, unico ? [unico] : listaSabores(producto, l.sabores, l.presentacion));
  return { ...r, texto: `${r.texto}${marca(l)}` };
}

// Un producto = una línea del ticket, aunque lleve blísteres y unidades o variantes de distinto precio.
function itemsDeProducto(producto: ProductoMadre, lineas: LineaCobro[]): ItemResumen[] {
  const filas = porPresentacion(lineas);
  if (filas.length <= 1) return filas.map((l, i) => itemDeLinea(producto, l, i));
  const unidades = filas.reduce((a, l) => a + l.cantidad * l.presentacion.factor, 0);
  const base = producto.presentaciones.find((x) => x.factor === 1) ?? { nombre: 'Unidad', factor: 1 };
  return [{
    id: `prod-${producto.productoId}`, tipo: 'producto', titulo: producto.nombre, subtitulo: cantidadConUnidad(unidades, base),
    detalles: [], renglones: filas.map((l) => renglonDe(producto, l)),
    monto: filas.some((l) => l.precio === null) ? null : filas.reduce((a, l) => a + l.centavos, 0) / CENTAVOS,
    unidades,
  }];
}

const salidasDeLineas = (lineas: (LineaCobro | LineaCombo)[]) => lineas.flatMap((l) => Object.entries(l.componentes).flatMap(([v, lugares]) => salidasDe(v, lugares)));

export function construirResumen(
  grupos: { producto: ProductoMadre; lineas: LineaCobro[] }[],
  combos: GrupoCombo[],
  ubicaciones: Ubicacion[],
): ResumenPedido {
  const items: ItemResumen[] = [
    ...combos.map((g) => itemDeCombo(g, ubicaciones)),
    ...grupos.flatMap((g) => itemsDeProducto(g.producto, g.lineas).map((it) => ({ ...it, tomar: tomarDe(g.producto, salidasDeLineas(g.lineas), ubicaciones) }))),
  ];
  const totalUnidades = items.reduce((a, it) => a + it.unidades, 0);
  return { items, totalUnidades };
}

export function textoParaCopiar(resumen: ResumenPedido, total: number): string {
  const lineas = ['Resumen de pedido:'];
  for (const it of resumen.items) {
    const monto = it.monto !== null ? formatCurrency(it.monto) : 'Sin precio';
    lineas.push(`• ${it.titulo} — ${monto}`);
    for (const r of it.renglones ?? []) {
      lineas.push(`  - ${r.texto}${r.monto === null ? '' : ` = ${formatCurrency(r.monto)}`}`, ...r.detalles.map((d) => `    ${d}`));
    }
    for (const d of it.detalles) lineas.push(`  - ${d}`);
  }
  lineas.push(`Total (${resumen.totalUnidades.toLocaleString('en-US')} u): ${formatCurrency(total)}`);
  return lineas.join('\n');
}
