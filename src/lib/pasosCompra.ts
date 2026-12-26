/**
 * pasosCompra.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Qué pasos tiene cada forma de comprar o recibir y qué le
 *            falta a cada paso para poder seguir.
 *
 * POR QUÉ EXISTE: El dueño pidió Compras en menos pasos (ronda 19):
 *            «Armar» junta proveedor y productos, y «Confirmar» junta
 *            dónde se guarda y el guardado. Los pasos largos siguen
 *            sirviendo mientras las pantallas cambian.
 *
 * DEPENDE DE: types/compras.ts
 * USADO EN:   hooks/useRecepcion.ts
 * ---------------------------------------------------------------
 */
import type { PasoRecepcion } from '@/types/compras';

export const PASOS_RECEPCION: PasoRecepcion[] = ['proveedor', 'donde', 'productos', 'revisar'];
// Nueva compra (pasos largos): antes de revisar, el comprobante y cómo se pagó.
export const PASOS_COMPRA_DIRECTA: PasoRecepcion[] = ['proveedor', 'donde', 'productos', 'pago', 'revisar'];
// Ronda 19. Comprar («Ya lo tengo») y recibir un pedido que llegó distinto.
export const PASOS_ARMAR_CONFIRMAR: PasoRecepcion[] = ['armar', 'confirmar'];
// Ronda 19. «Llegó todo»: el pedido ya trae proveedor y productos.
export const PASOS_LLEGO_TODO: PasoRecepcion[] = ['confirmar'];

/** El paso que guarda: con él la mercadería entra al inventario. */
export const esPasoFinal = (p: PasoRecepcion) => p === 'revisar' || p === 'confirmar';

interface EstadoPasos {
  proveedorId: string;
  ubicacionId: string;
  hayLineas: boolean;
  hayFaltas: boolean;
}

const FALTA = {
  proveedor: 'Seleccione quién entregó la mercadería.',
  donde: 'Seleccione dónde se guardará.',
  lineas: 'Agregue lo que llegó: búsquelo o escanee su código.',
  datos: 'Hay productos con datos pendientes: revise los marcados.',
};

function faltaEnProductos(e: EstadoPasos): string | null {
  if (!e.hayLineas) return FALTA.lineas;
  return e.hayFaltas ? FALTA.datos : null;
}

// Qué le falta al paso; null = se puede seguir.
export function faltaDelPasoRecepcion(paso: PasoRecepcion, e: EstadoPasos): string | null {
  if ((paso === 'proveedor' || paso === 'armar') && !e.proveedorId) return FALTA.proveedor;
  if ((paso === 'donde' || paso === 'confirmar') && !e.ubicacionId) return FALTA.donde;
  if (paso === 'productos' || paso === 'armar') return faltaEnProductos(e);
  // «Llegó todo» salta Armar: si el pedido llegó sin líneas válidas, se avisa al confirmar.
  if (paso === 'confirmar') return faltaEnProductos(e);
  return null;
}

/** Desde un pedido: con pasos largos se empieza en «¿Dónde la guardás?»; con los cortos, en el primero. */
export const pasoInicialDesdePedido = (pasos: PasoRecepcion[]) => Math.max(0, pasos.indexOf('donde'));
