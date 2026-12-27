/**
 * recorrido.ts
 *
 * PROPÓSITO:  Paradas del recorrido guiado: a qué pantalla va cada una, qué se
 *             hace ahí y qué parte de la pantalla se señala.
 * POR QUÉ EXISTE: Una guía en su propia página no enseña dónde está cada cosa;
 *             tiene que verse sobre las pantallas (dueño, 26-dic-2026).
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   components/erp/recorrido/
 */
import {
  RUTA_CAJA, RUTA_CLIENTES, RUTA_COMPRA_DIRECTA, RUTA_EN_CAMINO, RUTA_GUIA, RUTA_INICIO, RUTA_INVENTARIO,
  RUTA_MIEMBROS, RUTA_MOVIMIENTO, RUTA_PRODUCTO_NUEVO, RUTA_PEDIDOS, RUTA_PRODUCTOS, RUTA_PROVEEDORES, RUTA_REPORTES_ERP, RUTA_VENDER, RUTA_VENTAS,
} from '@/lib/routes';

export interface ParadaRecorrido {
  href: string;
  titulo: string;
  texto: string;
  // Selector CSS de lo que se señala en la pantalla. Si no está, solo se señala el menú.
  objetivo?: string;
}

export const PARADAS: readonly ParadaRecorrido[] = [
  { href: RUTA_INICIO, titulo: 'Dashboard', texto: 'Ventas del día, dinero disponible y pendientes de la empresa.' },
  { href: RUTA_VENDER, titulo: 'Vender', texto: 'Escanee o busque el producto y presione Cobrar. Requiere la caja abierta.', objetivo: 'main input[role="combobox"]' },
  { href: RUTA_CAJA, titulo: 'Turnos de caja', texto: 'Abra la caja al iniciar el día y ciérrela al terminar.', objetivo: 'main header' },
  { href: RUTA_PRODUCTOS, titulo: 'Lista de productos', texto: 'Catálogo con precios, códigos y presentaciones. Aquí se crea un producto nuevo.', objetivo: `main a[href="${RUTA_PRODUCTO_NUEVO}"]` },
  { href: RUTA_INVENTARIO, titulo: 'Existencias', texto: 'Cantidad disponible de cada producto. Aquí se registran ajustes y mermas.', objetivo: `main a[href^="${RUTA_MOVIMIENTO}"]` },
  { href: RUTA_COMPRA_DIRECTA, titulo: 'Comprar', texto: 'Elija el proveedor, agregue los productos y guarde la compra o el pedido.' },
  { href: RUTA_PEDIDOS, titulo: 'Pedidos', texto: 'Pedidos realizados a sus proveedores. Consúltelos o envíelos desde aquí.', objetivo: 'main h1' },
  { href: RUTA_EN_CAMINO, titulo: 'En ruta', texto: 'Pedidos por recibir. Registre aquí la mercadería cuando llegue.', objetivo: 'main header' },
  { href: RUTA_PROVEEDORES, titulo: 'Lista de proveedores', texto: 'Datos, compras, precios y saldo de cada proveedor.', objetivo: 'main input[type="search"]' },
  { href: RUTA_CLIENTES, titulo: 'Clientes', texto: 'Datos, crédito y abonos de cada cliente.', objetivo: 'main input[type="search"]' },
  { href: RUTA_VENTAS, titulo: 'Ventas', texto: 'Cada venta del día con su total, y el reporte por día o por mes.' },
  { href: RUTA_REPORTES_ERP, titulo: 'Reportes', texto: 'Análisis del negocio y reporte para el contador.' },
  { href: RUTA_MIEMBROS, titulo: 'Miembros', texto: 'Agregue a su personal y defina qué puede hacer cada persona.', objetivo: 'main header button' },
  { href: RUTA_GUIA, titulo: 'Guía de inicio', texto: 'Puede repetir este recorrido desde aquí cuando lo necesite.' },
];
