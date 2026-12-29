/**
 * guiaMovimiento.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Los textos y el orden de los pasos para registrar un
 *            ajuste, una merma o un traslado: qué pasó, por qué, dónde,
 *            productos y revisar. Y qué falta para pasar de cada paso.
 *
 * POR QUÉ EXISTE: En las pruebas, ver todo en una sola pantalla
 *            confundía (se elegía "Robo" para algo que se mojó). Un paso
 *            a la vez, con ejemplos en palabras de la tienda, deja menos
 *            lugar al error.
 *
 * USADO EN:   hooks/useMovimientoInventario.ts, components/erp/inventario/movimiento/*
 * ---------------------------------------------------------------
 */
import type { PasoMovimiento, TipoMovimiento } from '@/types/inventario';

export interface Opcion {
  nombre: string;
  ayuda: string;
}

export const QUE_PASO: Record<TipoMovimiento, Opcion & { ejemplo: string }> = {
  merma: { nombre: 'Se dañó, venció o perdió', ayuda: 'Se retira del inventario como pérdida.', ejemplo: 'Bolsas mojadas, algo vencido o quebrado.' },
  ajuste: { nombre: 'Diferencia de conteo', ayuda: 'La cantidad contada difiere del sistema.', ejemplo: 'EVI dice 15 y en el estante hay 13.' },
  traslado: { nombre: 'Mover entre bodega y tienda', ayuda: 'Cambia de lugar; el total no cambia.', ejemplo: 'Trasladar 2 cajas de la bodega a la tienda.' },
};

// El traslado no pregunta "por qué": sale de hacia dónde va.
export const MOTIVOS: Record<'ajuste' | 'merma', Opcion[]> = {
  merma: [
    { nombre: 'Vencido', ayuda: 'Pasó su fecha. Se muestra el lote vencido.' },
    { nombre: 'Dañado o roto', ayuda: 'Se mojó, se quebró, se aplastó o se abrió.' },
    { nombre: 'Robo', ayuda: 'Alguien se lo llevó sin pagar.' },
    { nombre: 'No aparece', ayuda: 'Se perdió y no se sabe cómo.' },
    { nombre: 'Mal estado', ayuda: 'Huele raro, tiene hongos, se derritió o se puso aguado.' },
    { nombre: 'Empaque dañado', ayuda: 'Bolsa rota, lata golpeada o sin sello: no apto para la venta.' },
    { nombre: 'Plaga o animales', ayuda: 'Ratones, gorgojos, cucarachas u hormigas lo arruinaron.' },
    { nombre: 'Mal guardado', ayuda: 'Se arruinó por calor, sol, humedad o se cortó la luz.' },
    { nombre: 'Devuelto por cliente', ayuda: 'Devuelto en mal estado, no apto para la venta.' },
    { nombre: 'Error al despachar', ayuda: 'Se entregó de más o se dio el producto equivocado.' },
    { nombre: 'Retirado por el proveedor', ayuda: 'El fabricante o el proveedor solicitó retirarlo de la venta.' },
    { nombre: 'Consumo propio', ayuda: 'Lo usó o se lo comió alguien de la tienda.' },
    { nombre: 'Regalo o muestra', ayuda: 'Se regaló a un cliente o se dio a probar.' },
    { nombre: 'Otro', ayuda: 'Ingrese el motivo.' },
  ],
  ajuste: [
    { nombre: 'Conteo físico', ayuda: 'Conteo del estante o la bodega.' },
    { nombre: 'Error al cargar', ayuda: 'El inventario inicial o una compra se registró con error.' },
    { nombre: 'Error en una venta', ayuda: 'Se cobró un producto por otro.' },
    { nombre: 'Otro', ayuda: 'Ingrese el motivo.' },
  ],
};

export const motivoTraslado = (destinoVendible: boolean) => (destinoVendible ? 'Surtir tienda' : 'Guardar en bodega');

export const TITULO_PASO: Record<PasoMovimiento, Opcion> = {
  tipo: { nombre: 'Motivo', ayuda: 'Merma, ajuste o traslado' },
  motivo: { nombre: 'Motivo', ayuda: 'Queda en el Kardex' },
  donde: { nombre: 'Ubicación', ayuda: 'Tienda o bodega' },
  productos: { nombre: 'Productos', ayuda: 'Productos y cantidades' },
  revisar: { nombre: 'Revisar y guardar', ayuda: 'Antes y después' },
};

export function pasosDe(tipo: TipoMovimiento): PasoMovimiento[] {
  return tipo === 'traslado' ? ['tipo', 'donde', 'productos', 'revisar'] : ['tipo', 'motivo', 'donde', 'productos', 'revisar'];
}

export interface EstadoPaso {
  tipo: TipoMovimiento;
  motivo: { opcion: string; detalle: string };
  origen: string;
  destino: string;
  lineas: number;
  lineasListas: boolean;
}

// null = se puede seguir.
export function faltaDelPaso(paso: PasoMovimiento, e: EstadoPaso): string | null {
  if (paso === 'motivo' && !e.motivo.opcion) return 'Seleccione por qué.';
  if (paso === 'motivo' && e.motivo.opcion === 'Otro' && !e.motivo.detalle.trim()) return 'Ingrese el motivo.';
  if (paso === 'donde' && !e.origen) return 'Seleccione la ubicación.';
  if (paso === 'donde' && e.tipo === 'traslado' && (!e.destino || e.destino === e.origen)) {
    return 'Para trasladar se necesitan dos ubicaciones distintas.';
  }
  if (paso === 'productos' && e.lineas === 0) return 'Agregue al menos un producto.';
  if (paso === 'productos' && !e.lineasListas) return 'Revise lo marcado en amarillo.';
  return null;
}
