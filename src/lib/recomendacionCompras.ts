/**
 * recomendacionCompras.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Contrato de datos, grupos de urgencia y cálculos puros para
 *            «Recomendación de compras» (Punto 70): explica existencias por
 *            lugar, ventas de 30 días, días de cobertura, lo que viene en
 *            ruta, último proveedor/costo y agrupación por proveedor.
 *
 * POR QUÉ EXISTE: «Qué comprar» mostraba solo «Falta pedir» sin contexto.
 *            Cada campo documenta si EXISTE o FALTA para que Claude arme
 *            las consultas SQL / hooks sin redefinir la UI.
 *
 * DEPENDE DE: lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/recomendacion/*,
 *             app/(erp)/muestra-compras/*
 * ---------------------------------------------------------------
 */

export type UrgenciaRecomendacion = 'agotado' | 'pocos_dias' | 'bajo_minimo';

export interface ExistenciaLugar {
  /** EXISTE (Existencia.porUbicacion + Ubicacion.nombre). */
  ubicacion: string;
  /** EXISTE (unidades base en esa ubicación). */
  cantidad: number;
}

export interface ProductoRecomendado {
  /** EXISTE (Producto.id). */
  productoId: string;
  /** EXISTE (Producto.nombre). */
  nombre: string;
  /** EXISTE (Producto.unidad). */
  unidadBase: string;
  /** EXISTE / derivado (agotado si total === 0; FALTA regla de pocos días usando ventas 30d). */
  urgencia: UrgenciaRecomendacion;
  /** EXISTE (Existencia.total). */
  existenciaTotal: number;
  /** EXISTE en Inventario (porUbicacion), FALTA expuesto en `PorComprar`. */
  existenciaPorLugar: ExistenciaLugar[];
  /** EXISTE (Producto.minimo). */
  minimo: number;
  /** EXISTE en `PorComprar.enCamino` (unidades base en pedidos abiertos). */
  enRuta: number;
  /** FALTA: unidades base vendidas del producto en los últimos 30 días. */
  ventas30Dias: number;
  /** FALTA: días estimados de cobertura = existenciaTotal / (ventas30Dias / 30). */
  diasRestantes: number | null;
  /** EXISTE (presentación más grande del producto, nombre). */
  presentacionSugerida: string | null;
  /** EXISTE (presentaciones[].factor). */
  factorPresentacion: number;
  /** EXISTE (`PorComprar.sugerido`, editable por el usuario). */
  cantidadSugerida: number;
  /** FALTA en `PorComprar`: último costo pagado por presentación (hoy existe solo avg_cost base). */
  ultimoCostoPresentacion: number | null;
  /** FALTA: último proveedor al que se le compró este producto. */
  ultimoProveedorId: string | null;
  /** FALTA: nombre del último proveedor. */
  ultimoProveedorNombre: string | null;
  /** FALTA: fecha 'AAAA-MM-DD' de la última compra registrada. */
  fechaUltimaCompra: string | null;
  /** FALTA (texto generado desde rotación + días sin existencia o bajo el mínimo). */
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
