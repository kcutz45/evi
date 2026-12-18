/**
 * recomendacionCompras.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Contrato de datos, grupos de urgencia y cálculos puros para
 *            «Recomendación de compras» (Punto 70): explica existencias por
 *            lugar, ventas de 30 días, días de cobertura, lo que viene en
 *            ruta, último proveedor/costo y agrupación por proveedor.
 *
 * POR QUÉ EXISTE: «Qué comprar» mostraba solo «Falta pedir» sin contexto.
 *            Los datos los arma lib/armarRecomendacion.ts.
 *
 * DEPENDE DE: lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/recomendacion/*, lib/armarRecomendacion.ts
 * ---------------------------------------------------------------
 */

export type UrgenciaRecomendacion = 'agotado' | 'pocos_dias' | 'bajo_minimo';

export interface ExistenciaLugar {
  ubicacion: string;
  cantidad: number;
}

export interface ProductoRecomendado {
  productoId: string;
  nombre: string;
  unidadBase: string;
  urgencia: UrgenciaRecomendacion;
  existenciaTotal: number;
  existenciaPorLugar: ExistenciaLugar[];
  minimo: number;
  enRuta: number;
  ventas30Dias: number;
  /** Días que alcanza la existencia al ritmo de 30 días; null = sin ventas. */
  diasRestantes: number | null;
  presentacionSugerida: string | null;
  factorPresentacion: number;
  cantidadSugerida: number;
  /** Costo de la presentación sugerida como venía en el último comprobante (sin compras: el promedio). */
  ultimoCostoPresentacion: number | null;
  ultimoProveedorId: string | null;
  ultimoProveedorNombre: string | null;
  fechaUltimaCompra: string | null;
  motivo: string;
}

export interface GrupoUrgenciaInfo {
  clave: UrgenciaRecomendacion;
  titulo: string;
  explicacion: string;
}

export const GRUPOS_URGENCIA: readonly GrupoUrgenciaInfo[] = [
  {
    clave: 'agotado',
    titulo: 'Agotados',
    explicacion: 'No hay existencias disponibles para la venta. Conviene reponerlos de inmediato.',
  },
  {
    clave: 'pocos_dias',
    titulo: 'Se acaban en pocos días',
    explicacion: 'Aún hay unidades, pero al ritmo de venta reciente se agotarán pronto.',
  },
  {
    clave: 'bajo_minimo',
    titulo: 'Bajo el mínimo',
    explicacion: 'Están por debajo del mínimo configurado, con varios días de cobertura aún.',
  },
];

export interface ResumenRecomendacion {
  productosSugeridos: number;
  costoEstimado: number;
  agotados: number;
}

export interface GrupoProveedorRecomendado {
  proveedorId: string | null;
  proveedorNombre: string;
  items: ProductoRecomendado[];
  subtotalEstimado: number;
}

export function costoLineaRecomendada(item: ProductoRecomendado, cantidad: number): number {
  if (!item.ultimoCostoPresentacion || cantidad <= 0) return 0;
  return Math.round(cantidad * item.ultimoCostoPresentacion * 100) / 100;
}

export function resumenRecomendacion(
  items: readonly ProductoRecomendado[],
  cantidades: Record<string, number>,
  excluidos: ReadonlySet<string>,
): ResumenRecomendacion {
  const activos = items.filter((it) => !excluidos.has(it.productoId));
  const costoEstimado = activos.reduce((s, it) => {
    const qty = cantidades[it.productoId] ?? it.cantidadSugerida;
    return s + costoLineaRecomendada(it, qty);
  }, 0);
  return {
    productosSugeridos: activos.length,
    costoEstimado: Math.round(costoEstimado * 100) / 100,
    agotados: activos.filter((it) => it.urgencia === 'agotado').length,
  };
}

export function agruparPorUrgencia(items: readonly ProductoRecomendado[]) {
  return GRUPOS_URGENCIA
    .map((grupo) => ({ grupo, items: items.filter((it) => it.urgencia === grupo.clave) }))
    .filter((g) => g.items.length > 0);
}

export function agruparPorProveedor(
  items: readonly ProductoRecomendado[],
  cantidades: Record<string, number>,
  excluidos: ReadonlySet<string>,
): GrupoProveedorRecomendado[] {
  const activos = items.filter((it) => !excluidos.has(it.productoId));
  const mapa = new Map<string, GrupoProveedorRecomendado>();
  for (const it of activos) {
    const clave = it.ultimoProveedorId ?? 'sin-proveedor';
    const actual = mapa.get(clave) ?? {
      proveedorId: it.ultimoProveedorId,
      proveedorNombre: it.ultimoProveedorNombre ?? 'Sin proveedor anterior asignado',
      items: [],
      subtotalEstimado: 0,
    };
    actual.items.push(it);
    actual.subtotalEstimado += costoLineaRecomendada(it, cantidades[it.productoId] ?? it.cantidadSugerida);
    mapa.set(clave, actual);
  }
  return [...mapa.values()].map((g) => ({
    ...g,
    subtotalEstimado: Math.round(g.subtotalEstimado * 100) / 100,
  }));
}
