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
  RUTA_BANCOS, RUTA_CAJA, RUTA_CATEGORIAS, RUTA_CLIENTES, RUTA_COMBOS, RUTA_COMPRA_DIRECTA, RUTA_EN_CAMINO, RUTA_ETIQUETAS, RUTA_FORMATO_DATOS, RUTA_GASTOS, RUTA_SUELDOS, RUTA_CONFIGURACION,
  RUTA_IMPORTAR_PRODUCTOS, RUTA_INVENTARIO_INICIAL, RUTA_LISTAS_PRECIOS, RUTA_MIEMBROS, RUTA_MOVIMIENTO, RUTA_PEDIDOS, RUTA_POR_PAGAR, RUTA_PRODUCTO_NUEVO,
  RUTA_PROVEEDORES, RUTA_REPORTES_ERP, RUTA_UBICACIONES, RUTA_VENDER, RUTA_VENTAS,
} from './routes';

// modulo: el id de su grupo en gruposNavErp.ts.
export interface TemaAyuda { id: string; modulo: string; titulo: string; que: string; pasos: string[]; href: string; accion: string }

export const TEMAS_AYUDA: readonly TemaAyuda[] = [
  { id: 'vender', modulo: 'vender', titulo: 'Hacer una venta', que: 'Con la caja abierta.', href: RUTA_VENDER, accion: 'Ir a vender',
    pasos: ['Escanee el código o busque el producto por su nombre.', 'Use + y −, o presione el número para ingresar la cantidad.', 'Presione Cobrar y elija el medio de pago.'] },
  { id: 'vender-cliente', modulo: 'vender', titulo: 'Vender a un cliente registrado', que: 'Para aplicar su precio o dejar la venta al crédito.', href: RUTA_VENDER, accion: 'Ir a vender',
    pasos: ['Presione «Agregar NIT» y búsquelo por NIT o nombre.', 'Su tipo de precio se aplica solo.', 'El saldo pendiente aparece en su ficha.'] },
  { id: 'ventas', modulo: 'ventas', titulo: 'Ver lo vendido', que: 'Ventas por día y por producto.', href: RUTA_VENTAS, accion: 'Ventas',
    pasos: ['Elija el período.', 'Presione una venta para ver su detalle.'] },
  { id: 'cliente', modulo: 'clientes', titulo: 'Crear un cliente', que: 'Registra sus datos, tipo de precio y saldo.', href: `${RUTA_CLIENTES}?nuevo=1`, accion: 'Nuevo cliente',
    pasos: ['Ingrese el nombre. Es lo único obligatorio.', 'Elija su tipo de precio: Público u otra lista que haya creado.', 'Al vender, elija al cliente y su precio se aplica solo.'] },
  { id: 'abono', modulo: 'clientes', titulo: 'Registrar un abono', que: 'Registra el pago de un cliente con saldo.', href: RUTA_CLIENTES, accion: 'Clientes',
    pasos: ['Abra la ficha del cliente.', 'Presione «Registrar abono» e ingrese el monto.', 'Elija la cuenta de destino.'] },
  { id: 'compra', modulo: 'compras', titulo: 'Registrar una compra', que: 'Para mercadería que ya tiene en el negocio. Suma existencia al guardar.', href: RUTA_COMPRA_DIRECTA, accion: 'Comprar',
    pasos: ['Elija al proveedor y agregue los productos con su costo.', 'Para producto sin costo, presione «Agregar bonificación».', 'Elija el lugar de recepción y el pago.'] },
  { id: 'pedidos', modulo: 'compras', titulo: 'Pedir a un proveedor', que: 'Un pedido es mercadería solicitada pendiente de recibir.', href: RUTA_PEDIDOS, accion: 'Pedidos',
    pasos: ['Presione «Nuevo pedido».', 'Elija al proveedor, los productos y la fecha de entrega.', 'Mientras no llega, no suma existencia.'] },
  { id: 'recibir', modulo: 'compras', titulo: 'Recibir mercadería en camino', que: 'Al recibirlo, la mercadería se registra en el inventario.', href: RUTA_EN_CAMINO, accion: 'Por recibir',
    pasos: ['En Por recibir, abra la compra o el pedido por recibir.', 'Compare con el ticket y corrija las diferencias.', 'Guarde: la existencia se suma sola.'] },
  { id: 'proveedor', modulo: 'proveedores', titulo: 'Crear un proveedor', que: 'Empresas que suministran la mercadería.', href: `${RUTA_PROVEEDORES}?nuevo=1`, accion: 'Nuevo proveedor',
    pasos: ['Ingrese su nombre.', 'Si otorga crédito, indique los días.', 'Al comprar, elíjalo de la lista.'] },
  { id: 'por-pagar', modulo: 'proveedores', titulo: 'Pagar una compra al crédito', que: 'Saldo y vencimiento por proveedor.', href: RUTA_POR_PAGAR, accion: 'Créditos activos',
    pasos: ['Elija la compra pendiente.', 'Ingrese el monto y la cuenta de origen.'] },
  { id: 'producto', modulo: 'productos', titulo: 'Crear un producto', que: 'Empiece por aquí: sin productos no se puede vender.', href: RUTA_PRODUCTO_NUEVO, accion: 'Nuevo producto',
    pasos: ['Qué es: elija cómo se vende e ingrese el nombre.', 'Presentaciones: escanee el código de la unidad. Si también vende fardos o cajas, agréguelos e indique cuántas unidades contienen.', 'Precio: ingrese el de cada presentación.', 'Revise y guarde.'] },
  { id: 'excel', modulo: 'productos', titulo: 'Subir muchos productos', que: 'De una sola vez, desde un archivo de Excel.', href: RUTA_IMPORTAR_PRODUCTOS, accion: 'Subir desde Excel',
    pasos: ['Descargue la plantilla y llene una fila por producto.', 'Suba el archivo: se muestran los renglones por corregir.', 'Confirme. Después registre la existencia de cada producto.'] },
  { id: 'listas', modulo: 'productos', titulo: 'Dar precios distintos', que: 'Una lista es un precio según el cliente: Público, Mayorista.', href: RUTA_LISTAS_PRECIOS, accion: 'Listas de precios',
    pasos: ['Cree la lista.', 'En la ficha del producto, Precios, ingrese el precio de esa lista.', 'Elija esa lista en el cliente.'] },
  { id: 'escalas', modulo: 'productos', titulo: 'Precio por cantidad', que: 'El precio baja al llevar más. Ejemplo: 1 a Q22.00; desde 12, a Q20.00 cada uno.', href: RUTA_LISTAS_PRECIOS, accion: 'Listas de precios',
    pasos: ['Abra la ficha del producto y presione Editar.', 'En Precios, presione el lápiz de la presentación.', 'Presione «Agregar escala» e ingrese desde qué cantidad y a qué precio.'] },
  { id: 'combos', modulo: 'productos', titulo: 'Crear un combo', que: 'Una promoción que se aplica sola al vender.', href: RUTA_COMBOS, accion: 'Combos',
    pasos: ['Elija el tipo. «Con regalo»: paga 6 y lleva 1 gratis. «Precio especial»: 3 por Q25.00.', 'Elija el producto y la cantidad.', 'Si desea, limite cuántos regalos hay o hasta qué fecha.'] },
  { id: 'categorias', modulo: 'productos', titulo: 'Ordenar por categorías', que: 'Bebidas, Lácteos, Limpieza.', href: RUTA_CATEGORIAS, accion: 'Categorías',
    pasos: ['Cree la categoría o elija una sugerida.', 'Asígnela al crear el producto o desde su ficha.'] },
  { id: 'etiquetas', modulo: 'productos', titulo: 'Imprimir etiquetas', que: 'Para productos sin código de barras.', href: RUTA_ETIQUETAS, accion: 'Etiquetas',
    pasos: ['Agregue los productos.', 'Si no tienen código, presione «Generar código».', 'Elija el papel e imprima.'] },
  { id: 'formato', modulo: 'productos', titulo: 'Que todos escriban igual', que: 'Cómo se guardan los nombres y el código interno.', href: RUTA_FORMATO_DATOS, accion: 'Formato de datos',
    pasos: ['Elija mayúsculas, minúsculas o primera letra mayúscula.', 'Indique las letras y los dígitos del código interno.'] },
  { id: 'inicial', modulo: 'inventario', titulo: 'Registrar el inventario inicial', que: 'La existencia con la que comienza.', href: RUTA_INVENTARIO_INICIAL, accion: 'Inventario inicial',
    pasos: ['Elija la bodega o tienda.', 'Ingrese la existencia y el costo de cada producto.', 'Guarde. Se hace una sola vez; después suman las compras.'] },
  { id: 'ajuste', modulo: 'inventario', titulo: 'Corregir, dar de baja o trasladar', que: 'Cuando el conteo no coincide, algo se dañó o cambia de bodega.', href: RUTA_MOVIMIENTO, accion: 'Nuevo movimiento',
    pasos: ['Elija el motivo y la ubicación.', 'Agregue los productos y la cantidad.', 'Indique el motivo y guarde.'] },
  { id: 'bodegas', modulo: 'inventario', titulo: 'Crear bodegas y tiendas', que: 'La bodega solo guarda; la tienda guarda y vende.', href: RUTA_UBICACIONES, accion: 'Bodegas y tiendas',
    pasos: ['Elija Bodega o Tienda e ingrese el nombre.', 'Al comprar, elija el lugar de recepción.', 'Para mover mercadería entre ellas, use Traslado.'] },
  { id: 'abrir-caja', modulo: 'caja', titulo: 'Abrir y cerrar la caja', que: 'Sin caja abierta no se puede cobrar.', href: RUTA_CAJA, accion: 'Turnos de caja',
    pasos: ['Al iniciar, ingrese el efectivo con el que comienza.', 'Durante el día, registre ingresos, egresos y retiros.', 'Al terminar, registre el efectivo contado y cierre la caja.'] },
  { id: 'banco', modulo: 'bancos', titulo: 'Agregar una cuenta de banco', que: 'Para pagar o cobrar con transferencia, cheque o depósito.', href: RUTA_BANCOS, accion: 'Bancos',
    pasos: ['Presione «Agregar cuenta».', 'Ingrese el banco, los últimos 4 números y el saldo actual.', 'Al pagar una compra, elija esa cuenta.'] },
  { id: 'gastos', modulo: 'gastos', titulo: 'Registrar un gasto', que: 'Alquiler, luz, combustible, fletes y otros.', href: RUTA_GASTOS, accion: 'Gastos',
    pasos: ['Presione «Registrar gasto» e ingrese el monto y la categoría.', 'Elija la cuenta de origen.', 'Lo que se repite, agréguelo en «Gastos fijos»: recibirá un aviso cuando toque pagarlo.'] },
  { id: 'sueldos', modulo: 'sueldos', titulo: 'Pagar a un empleado', que: 'Por día, por quincena o por mes.', href: RUTA_SUELDOS, accion: 'Sueldos',
    pasos: ['Agregue al empleado con lo que gana.', 'Presione «Pagar», revise los días y elija la cuenta de origen.', 'Si no le paga hoy, marque su día: queda pendiente.'] },
  { id: 'ubicacion', modulo: 'configuracion', titulo: 'Fijar la ubicación del negocio', que: 'Para comprobar la entrada y la salida de sus empleados.', href: RUTA_CONFIGURACION, accion: 'Configuración',
    pasos: ['Ábralo desde el teléfono, estando en el negocio.', 'En «Ubicación», presione «Usar mi ubicación actual» y permítala.', 'Gire la ruleta para elegir los metros a la redonda y guarde.'] },
  { id: 'reportes', modulo: 'reportes', titulo: 'Ver cómo va el negocio', que: 'Ventas, ganancia y reporte para el contador.', href: RUTA_REPORTES_ERP, accion: 'Reportes',
    pasos: ['Elija el reporte y el período.', 'Descárguelo si lo necesita en Excel.'] },
  { id: 'equipo', modulo: 'miembros', titulo: 'Dar acceso a una persona', que: 'Cada persona ingresa con su teléfono y su PIN.', href: RUTA_MIEMBROS, accion: 'Miembros',
    pasos: ['Presione agregar e ingrese su nombre y teléfono.', 'Elija su rol: Cajero vende y cobra; Bodeguero recibe y cuenta mercadería; Gerente administra; Contador consulta reportes.', 'Entréguele su PIN.'] },
];
