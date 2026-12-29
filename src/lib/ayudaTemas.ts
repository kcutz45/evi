/**
 * ayudaTemas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cómo se hace cada cosa, en pasos cortos, agrupado por el
 *            módulo donde se hace y con el enlace a su pantalla.
 *
 * POR QUÉ EXISTE: Quien no sabe cómo crear un producto o qué es «En ruta»
 *            debe encontrarlo en un solo lugar (dueño, 27-dic-2026).
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   components/erp/guia/ModuloGuia.tsx, lib/mapaGuia.ts
 * ---------------------------------------------------------------
 */
import {
  RUTA_BANCOS, RUTA_CAJA, RUTA_CATEGORIAS, RUTA_CLIENTES, RUTA_COMBOS, RUTA_COMPRA_DIRECTA, RUTA_EN_CAMINO, RUTA_ETIQUETAS, RUTA_FORMATO_DATOS,
  RUTA_IMPORTAR_PRODUCTOS, RUTA_INVENTARIO_INICIAL, RUTA_LISTAS_PRECIOS, RUTA_MIEMBROS, RUTA_MOVIMIENTO, RUTA_PEDIDOS, RUTA_POR_PAGAR, RUTA_PRODUCTO_NUEVO,
  RUTA_PROVEEDORES, RUTA_REPORTES_ERP, RUTA_UBICACIONES, RUTA_VENDER, RUTA_VENTAS,
} from './routes';

// modulo: el id de su grupo en gruposNavErp.ts.
export interface TemaAyuda { id: string; modulo: string; titulo: string; que: string; pasos: string[]; href: string; accion: string }

export const TEMAS_AYUDA: readonly TemaAyuda[] = [
  { id: 'vender', modulo: 'vender', titulo: 'Hacer una venta', que: 'Con la caja abierta.', href: RUTA_VENDER, accion: 'Ir a vender',
    pasos: ['Escanee el código o busque el producto por su nombre.', 'Use + y −, o toque el número para escribir la cantidad.', 'Presione Cobrar y elija cómo le pagan.'] },
  { id: 'vender-cliente', modulo: 'vender', titulo: 'Vender a un cliente registrado', que: 'Para aplicar su precio o dejar la venta al crédito.', href: RUTA_VENDER, accion: 'Ir a vender',
    pasos: ['Presione «Agregar NIT» y búsquelo por NIT o nombre.', 'Su tipo de precio se aplica solo.', 'Si queda debiendo, el saldo aparece en su ficha.'] },
  { id: 'ventas', modulo: 'ventas', titulo: 'Ver lo vendido', que: 'Cuánto vendió, por día y por producto.', href: RUTA_VENTAS, accion: 'Ventas',
    pasos: ['Elija el período.', 'Toque una venta para ver su detalle.'] },
  { id: 'cliente', modulo: 'clientes', titulo: 'Crear un cliente', que: 'Guarda sus datos, su tipo de precio y lo que debe.', href: `${RUTA_CLIENTES}?nuevo=1`, accion: 'Nuevo cliente',
    pasos: ['Ingrese el nombre. Es lo único obligatorio.', 'Elija su tipo de precio: Público u otra lista que haya creado.', 'Al vender, elija al cliente y su precio se aplica solo.'] },
  { id: 'abono', modulo: 'clientes', titulo: 'Registrar un abono', que: 'Cuando un cliente paga lo que debe.', href: RUTA_CLIENTES, accion: 'Clientes',
    pasos: ['Abra la ficha del cliente.', 'Presione «Registrar abono» e ingrese el monto.', 'Elija a qué cuenta entró el dinero.'] },
  { id: 'compra', modulo: 'compras', titulo: 'Registrar una compra', que: 'Para mercadería que ya tiene en el negocio. Suma existencia al guardar.', href: RUTA_COMPRA_DIRECTA, accion: 'Comprar',
    pasos: ['Elija al proveedor y agregue los productos con su costo.', 'Si le dieron producto gratis, presione «Agregar bonificación».', 'Elija dónde se guarda y cómo pagó.'] },
  { id: 'pedidos', modulo: 'compras', titulo: 'Pedir a un proveedor', que: 'Un pedido es lo que ya encargó y todavía no llega.', href: RUTA_PEDIDOS, accion: 'Pedidos',
    pasos: ['Presione «Nuevo pedido».', 'Elija al proveedor, los productos y la fecha de entrega.', 'Mientras no llega, no suma existencia.'] },
  { id: 'recibir', modulo: 'compras', titulo: 'Recibir lo que viene en camino', que: 'Al recibirlo, la mercadería entra al inventario.', href: RUTA_EN_CAMINO, accion: 'Por recibir',
    pasos: ['En Por recibir, abra la compra o el pedido que llegó.', 'Compare con el ticket y cambie solo lo que no llegó igual.', 'Guarde: la existencia se suma sola.'] },
  { id: 'proveedor', modulo: 'proveedores', titulo: 'Crear un proveedor', que: 'A quién le compra.', href: `${RUTA_PROVEEDORES}?nuevo=1`, accion: 'Nuevo proveedor',
    pasos: ['Ingrese su nombre.', 'Si le da crédito, indique los días.', 'Al comprar, elíjalo de la lista.'] },
  { id: 'por-pagar', modulo: 'proveedores', titulo: 'Pagar una compra al crédito', que: 'Lo que debe a cada proveedor y cuándo vence.', href: RUTA_POR_PAGAR, accion: 'Créditos activos',
    pasos: ['Elija la compra pendiente.', 'Ingrese cuánto paga y de qué cuenta sale.'] },
  { id: 'producto', modulo: 'productos', titulo: 'Crear un producto', que: 'Empiece por aquí: sin productos no se puede vender.', href: RUTA_PRODUCTO_NUEVO, accion: 'Nuevo producto',
    pasos: ['Qué es: elija cómo se vende e ingrese el nombre.', 'Presentaciones: escanee el código de la unidad. Si también vende fardos o cajas, agréguelos e indique cuántas unidades traen.', 'Precio: ingrese el de cada presentación.', 'Revise y guarde.'] },
  { id: 'excel', modulo: 'productos', titulo: 'Subir muchos productos', que: 'De una sola vez, desde un archivo de Excel.', href: RUTA_IMPORTAR_PRODUCTOS, accion: 'Subir desde Excel',
    pasos: ['Descargue la plantilla y llene una fila por producto.', 'Suba el archivo: verá qué está listo y qué falta corregir.', 'Confirme. Después cargue cuántos tiene de cada uno.'] },
  { id: 'listas', modulo: 'productos', titulo: 'Dar precios distintos', que: 'Una lista es un precio según el cliente: Público, Mayorista.', href: RUTA_LISTAS_PRECIOS, accion: 'Listas de precios',
    pasos: ['Cree la lista.', 'En la ficha del producto, Precios, ingrese el precio de esa lista.', 'Elija esa lista en el cliente.'] },
  { id: 'escalas', modulo: 'productos', titulo: 'Precio por cantidad', que: 'El precio baja al llevar más. Ejemplo: 1 a Q22.00; desde 12, a Q20.00 cada uno.', href: RUTA_LISTAS_PRECIOS, accion: 'Listas de precios',
    pasos: ['Abra la ficha del producto y presione Editar.', 'En Precios, toque el lápiz de la presentación.', 'Presione «Agregar escala» e ingrese desde qué cantidad y a qué precio.'] },
  { id: 'combos', modulo: 'productos', titulo: 'Crear un combo', que: 'Una promoción que se aplica sola al vender.', href: RUTA_COMBOS, accion: 'Combos',
    pasos: ['Elija el tipo. «Con regalo»: paga 6 y lleva 1 gratis. «Precio especial»: 3 por Q25.00.', 'Elija el producto y la cantidad.', 'Si desea, limite cuántos regalos hay o hasta qué fecha.'] },
  { id: 'categorias', modulo: 'productos', titulo: 'Ordenar por categorías', que: 'Bebidas, Lácteos, Limpieza.', href: RUTA_CATEGORIAS, accion: 'Categorías',
    pasos: ['Cree la categoría o elija una sugerida.', 'Asígnela al crear el producto o desde su ficha.'] },
  { id: 'etiquetas', modulo: 'productos', titulo: 'Imprimir etiquetas', que: 'Para productos sin código de barras.', href: RUTA_ETIQUETAS, accion: 'Etiquetas',
    pasos: ['Agregue los productos.', 'Si no tienen código, presione «Generar código».', 'Elija el papel e imprima.'] },
  { id: 'formato', modulo: 'productos', titulo: 'Que todos escriban igual', que: 'Cómo se guardan los nombres y el código interno.', href: RUTA_FORMATO_DATOS, accion: 'Formato de datos',
    pasos: ['Elija mayúsculas, minúsculas o primera letra mayúscula.', 'Indique las letras y los dígitos del código interno.'] },
  { id: 'inicial', modulo: 'inventario', titulo: 'Cargar lo que ya tiene', que: 'La existencia con la que comienza.', href: RUTA_INVENTARIO_INICIAL, accion: 'Inventario inicial',
    pasos: ['Elija la bodega o tienda.', 'Ingrese cuántos hay de cada producto y su costo.', 'Guarde. Se hace una sola vez; después suman las compras.'] },
  { id: 'ajuste', modulo: 'inventario', titulo: 'Corregir, dar de baja o trasladar', que: 'Cuando el conteo no coincide, algo se dañó o cambia de bodega.', href: RUTA_MOVIMIENTO, accion: 'Nuevo movimiento',
    pasos: ['Elija qué pasó y dónde.', 'Agregue los productos y la cantidad.', 'Indique el motivo y guarde.'] },
  { id: 'bodegas', modulo: 'inventario', titulo: 'Crear bodegas y tiendas', que: 'La bodega solo guarda; la tienda guarda y vende.', href: RUTA_UBICACIONES, accion: 'Bodegas y tiendas',
    pasos: ['Elija Bodega o Tienda e ingrese el nombre.', 'Al comprar, elija en cuál se guarda.', 'Para mover mercadería entre ellas, use Traslado.'] },
  { id: 'abrir-caja', modulo: 'caja', titulo: 'Abrir y cerrar la caja', que: 'Sin caja abierta no se puede cobrar.', href: RUTA_CAJA, accion: 'Turnos de caja',
    pasos: ['Al iniciar, ingrese el efectivo con el que comienza.', 'Durante el día, registre ingresos, egresos y retiros.', 'Al terminar, cuente el dinero y cierre la caja.'] },
  { id: 'banco', modulo: 'bancos', titulo: 'Agregar una cuenta de banco', que: 'Para pagar o cobrar con transferencia, cheque o depósito.', href: RUTA_BANCOS, accion: 'Bancos',
    pasos: ['Presione «Agregar cuenta».', 'Ingrese el banco, los últimos 4 números y cuánto tiene hoy.', 'Al pagar una compra, elija esa cuenta.'] },
  { id: 'reportes', modulo: 'reportes', titulo: 'Ver cómo va el negocio', que: 'Ventas, ganancia y lo que entrega al contador.', href: RUTA_REPORTES_ERP, accion: 'Reportes',
    pasos: ['Elija el reporte y el período.', 'Descárguelo si lo necesita en Excel.'] },
  { id: 'equipo', modulo: 'miembros', titulo: 'Dar acceso a una persona', que: 'Cada quien entra con su teléfono y su PIN.', href: RUTA_MIEMBROS, accion: 'Miembros',
    pasos: ['Presione agregar e ingrese su nombre y teléfono.', 'Elija su rol: Cajero vende y cobra; Bodeguero recibe y cuenta mercadería; Gerente administra; Contador consulta reportes.', 'Entréguele su PIN.'] },
];
