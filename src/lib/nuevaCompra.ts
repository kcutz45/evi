/**
 * nuevaCompra.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Contrato de datos y ayudas puras para el flujo rediseñado
 *            de «Nueva compra» (Punto 68): tipo de ingreso (en sitio o
 *            en ruta), destino, fecha esperada y resumen con forma de pago.
 *
 * POR QUÉ EXISTE: Separa el contrato con Claude del diseño visual puro
 *            en components/erp/compras/nuevaCompra/* y /muestra-compras.
 *            Cada campo indica si EXISTE o FALTA en la base actual.
 *
 * DEPENDE DE: date-fns (solo formateo de fecha legible)
 * USADO EN:   components/erp/compras/nuevaCompra/*,
 *             app/(erp)/muestra-compras/*
 * ---------------------------------------------------------------
 */
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

/** FALTA: hoy confirm_purchase_receipt siempre ingresa al inventario inmediato. */
export type TipoCompraNueva = 'en_sitio' | 'en_ruta';

/** FALTA dentro de Nueva compra: hoy se anota hasta /compras/facturas/nueva. */
export type FormaPagoPrevista = 'contado' | 'credito';

export interface UbicacionCompra {
  /** EXISTE (locations.id / Ubicacion.id). */
  id: string;
  /** EXISTE (locations.name / Ubicacion.nombre). */
  nombre: string;
  /** EXISTE (locations.is_sellable / Ubicacion.vendible). */
  vendible: boolean;
  /** EXISTE en SQL (locations.kind), FALTA en Ubicacion TS actual. */
  tipo?: string;
}

export interface LineaNuevaCompra {
  /** EXISTE (clave UI en LineaRecepcion.clave). */
  clave: string;
  /** EXISTE (products.id). */
  productoId: string;
  /** EXISTE (products.name). */
  productoNombre: string;
  /** EXISTE (presentations.name). */
  presentacionNombre: string;
  /** EXISTE (presentations.factor). */
  factor: number;
  /** EXISTE (LineaRecepcion.cantidad). */
  cantidad: number;
  /** EXISTE (LineaRecepcion.costo con IVA según régimen). */
  costoUnitario: number;
  /** EXISTE (producto de cantidad × costoUnitario). */
  subtotal: number;
  /** EXISTE en LineaRecepcion.bonificaciones. */
  bonificaciones: number;
}

export interface DatosNuevaCompra {
  /** FALTA en useRecepcion / SQL: distingue ingreso inmediato vs compra en tránsito. */
  tipo: TipoCompraNueva;
  /** EXISTE (LineaRecepcion / FormaRecepcion.proveedorId; FALTA soporte de «sin registrar»). */
  proveedorId: string | null;
  /** EXISTE (providers/suppliers.name). */
  proveedorNombre: string;
  /** FALTA: permitir compra con proveedor ocasional sin registro previo. */
  proveedorSinRegistrar: boolean;
  /** EXISTE (FormaRecepcion.ubicacionId) — pasa a ser «destino» en compras en ruta. */
  destinoId: string;
  /** EXISTE (Ubicacion.nombre). */
  destinoNombre: string;
  /** EXISTE como booleano vendible en Ubicacion. */
  destinoVendible: boolean;
  /** FALTA en recepción directa (existe solo en purchase_orders.expected_date). */
  fechaLlegada: string;
  /** EXISTE (FormaRecepcion.lineas adaptadas). */
  lineas: LineaNuevaCompra[];
  /** EXISTE (FormaRecepcion.total). */
  total: number;
  /** FALTA en este paso (se captura recién en /compras/facturas/nueva). */
  formaPagoPrevista: FormaPagoPrevista;
}

/** Texto claro para elegir ubicación sin repetir «Se vende desde aquí». */
export function descripcionUbicacion(u: UbicacionCompra, totalVendibles: number): string {
  if (!u.vendible) return 'Solo almacenamiento: para vender en mostrador se traslada después.';
  if (totalVendibles > 1 && /bodega/i.test(u.nombre)) {
    return 'Bodega con despacho habilitado: almacena volumen y permite vender.';
  }
  if (totalVendibles > 1) return 'Punto de venta principal: disponible para vender en caja de inmediato.';
  return 'Disponible para vender en caja de inmediato.';
}

/** Formatea 'AAAA-MM-DD' como «jueves 19 dic» o texto seguro si falta fecha. */
export function fechaCortaConDia(iso: string): string {
  if (!iso) return 'fecha por definir';
  try {
    return format(parseISO(iso), 'EEEE d MMM', { locale: es });
  } catch {
    return iso;
  }
}

/** Frase principal del último paso explicando exactamente qué sucede al guardar. */
export function resumenDestinoCompra(tipo: TipoCompraNueva, destinoNombre: string, fechaLlegada: string): string {
  if (tipo === 'en_sitio') return `Entra al inventario de ${destinoNombre || 'la ubicación elegida'} ahora mismo.`;
  return `Queda en ruta hacia ${destinoNombre || 'la ubicación elegida'}; llega el ${fechaCortaConDia(fechaLlegada)}.`;
}
