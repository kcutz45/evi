/**
 * movimientos.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Qué clase es cada movimiento (compra, venta, ajuste…),
 *            qué document_type pide cada filtro y cómo se juntan las
 *            filas de stock_moves en un documento por tarjeta.
 *
 * POR QUÉ EXISTE: Historial de movimientos pedido por el cliente
 *            (17-dic-2026). Funciones puras: el servicio lee y la
 *            pantalla solo pinta.
 *
 * DEPENDE DE: types/movimientos.ts
 * USADO EN:   services/erp/movimientosService.ts, hooks/useMovimientos.ts,
 *             components/erp/inventario/historial/*
 * ---------------------------------------------------------------
 */
import type { ClaseMovimiento, DocumentoMovimiento, FiltroMovimientos, MovimientoPlano } from '@/types/movimientos';

const CLASE_TIPO: Record<string, ClaseMovimiento> = {
  sale: 'venta', sale_void: 'venta', receipt: 'compra', receipt_void: 'compra',
};
const CLASE_INVENTARIO: Record<string, ClaseMovimiento> = {
  inicial: 'inicial', ajuste: 'ajuste', merma: 'merma', traslado: 'traslado',
};

// tipo: document_type de stock_moves; kind: el de inventory_documents (si es de inventario).
export function claseDe(tipo: string, kind: string | null): ClaseMovimiento {
  if (tipo === 'inventory') return (kind && CLASE_INVENTARIO[kind]) || 'otro';
  return CLASE_TIPO[tipo] ?? 'otro';
}

// Qué document_type pedirle a la base para cada filtro (null = todos).
export const TIPOS_FILTRO: Record<FiltroMovimientos, string[] | null> = {
  todos: null,
  compra: ['receipt', 'receipt_void'],
  venta: ['sale', 'sale_void'],
  ajuste: ['inventory'], merma: ['inventory'], traslado: ['inventory'], inicial: ['inventory'],
};

export const OPCIONES_FILTRO: { valor: FiltroMovimientos; texto: string }[] = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'compra', texto: 'Compras' },
  { valor: 'venta', texto: 'Ventas' },
  { valor: 'ajuste', texto: 'Ajustes' },
  { valor: 'merma', texto: 'Mermas' },
  { valor: 'traslado', texto: 'Traslados' },
  { valor: 'inicial', texto: 'Inventario inicial' },
];

const redondear = (n: number) => Math.round(n * 1000) / 1000;

// Las filas llegan del más nuevo al más viejo; el documento toma la fecha de su primera fila.
export function agruparMovimientos(movs: MovimientoPlano[], filtro: FiltroMovimientos): DocumentoMovimiento[] {
  const docs = new Map<string, DocumentoMovimiento>();
  for (const m of movs) {
    if (filtro !== 'todos' && m.clase !== filtro) continue;
    const doc = docs.get(m.clave) ?? { clave: m.clave, clase: m.clase, documento: m.documento, fecha: m.fecha, nota: m.nota, lineas: [], entra: 0, sale: 0 };
    doc.lineas.push({ id: m.id, producto: m.producto, productoId: m.productoId, sabor: m.sabor, unidad: m.unidad, cantidad: m.cantidad, de: m.de, a: m.a, cambio: m.cambio });
    doc.entra = redondear(doc.entra + Math.max(m.cambio, 0));
    doc.sale = redondear(doc.sale + Math.max(-m.cambio, 0));
    docs.set(m.clave, doc);
  }
  return [...docs.values()];
}

const cifra = (n: number) => n.toLocaleString('es-GT', { maximumFractionDigits: 3 });

// «Entraron 24 · Salieron 3», «Se movieron 12 de lugar».
export function resumenDocumento(d: DocumentoMovimiento): string {
  const partes = [d.entra > 0 ? `Entraron ${cifra(d.entra)}` : null, d.sale > 0 ? `Salieron ${cifra(d.sale)}` : null].filter(Boolean);
  if (partes.length > 0) return partes.join(' · ');
  const movidas = d.lineas.reduce((s, l) => s + l.cantidad, 0);
  return `Se movieron ${cifra(redondear(movidas))} de lugar`;
}

export const textoCantidad = (n: number) => cifra(n);
