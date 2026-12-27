/**
 * ayudaTemas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los temas de Ayuda: qué es cada cosa y cómo se hace, en pasos
 *            cortos y con el enlace a su pantalla.
 *
 * POR QUÉ EXISTE: Quien no sabe cómo crear un cliente o qué es «En ruta»
 *            debe encontrarlo en un solo lugar (dueño, 27-dic-2026).
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   components/erp/guia/AyudaTemas.tsx
 * ---------------------------------------------------------------
 */
import {
  RUTA_CLIENTES, RUTA_COMBOS, RUTA_CUENTAS_DINERO, RUTA_EN_CAMINO, RUTA_COMPRAS, RUTA_LISTAS_PRECIOS, RUTA_MIEMBROS, RUTA_PEDIDOS, RUTA_UBICACIONES,
} from './routes';

export interface TemaAyuda { id: string; titulo: string; que: string; pasos: string[]; href: string; accion: string }

export const TEMAS_AYUDA: readonly TemaAyuda[] = [
  { id: 'cliente', titulo: 'Crear un cliente', que: 'Guarda sus datos, su tipo de precio y lo que debe.', href: `${RUTA_CLIENTES}?nuevo=1`, accion: 'Nuevo cliente',
    pasos: ['Ingrese el nombre. Es lo único obligatorio.', 'Elija su tipo de precio: Público u otra lista que haya creado.', 'Al vender, elija al cliente y su precio se aplica solo.'] },
  { id: 'listas', titulo: 'Dar precios distintos', que: 'Una lista es un precio según el cliente: Público, Mayorista.', href: RUTA_LISTAS_PRECIOS, accion: 'Listas de precios',
    pasos: ['Cree la lista.', 'En la ficha del producto, Precios, ingrese el precio de esa lista.', 'Elija esa lista en el cliente.'] },
  { id: 'escalas', titulo: 'Precio por cantidad', que: 'El precio baja al llevar más. Ejemplo: 1 a Q22.00; desde 12, a Q20.00 cada uno.', href: RUTA_LISTAS_PRECIOS, accion: 'Listas de precios',
    pasos: ['Abra la ficha del producto y presione Editar.', 'En Precios, toque el lápiz de la presentación.', 'Presione «Agregar escala» e ingrese desde qué cantidad y a qué precio.'] },
  { id: 'combos', titulo: 'Crear un combo', que: 'Una promoción que se aplica sola al vender.', href: RUTA_COMBOS, accion: 'Combos',
    pasos: ['Elija el tipo. «Con regalo»: paga 6 y lleva 1 gratis. «Precio especial»: 3 por Q25.00.', 'Elija el producto y la cantidad.', 'Si desea, limite cuántos regalos hay o hasta qué fecha.'] },
  { id: 'pedidos', titulo: 'Pedir a un proveedor', que: 'Un pedido es lo que ya encargó y todavía no llega.', href: RUTA_PEDIDOS, accion: 'Pedidos',
    pasos: ['Pedidos: elija al proveedor, los productos y la fecha de entrega.', 'En ruta: muestra lo que está por llegar.', 'Al recibirlo, la mercadería entra al inventario.'] },
  { id: 'en-ruta', titulo: 'Pedidos, En ruta y Resumen', que: 'Tres vistas de Compras.', href: RUTA_EN_CAMINO, accion: 'En ruta',
    pasos: ['Pedidos: para encargar y ver el calendario.', 'En ruta: para dar seguimiento y recibir.', 'Resumen: cuánto ha comprado y qué falta por hacer.'] },
  { id: 'compra', titulo: 'Compra normal', que: 'Para mercadería que ya tiene en el negocio. Suma existencia al guardar.', href: RUTA_COMPRAS, accion: 'Compras',
    pasos: ['Elija al proveedor y agregue los productos con su costo.', 'Si le dieron producto gratis, presione «Agregar bonificación».', 'Elija dónde se guarda y cómo pagó.'] },
  { id: 'bodegas', titulo: 'Crear bodegas y tiendas', que: 'La bodega solo guarda; la tienda guarda y vende.', href: RUTA_UBICACIONES, accion: 'Bodegas y tiendas',
    pasos: ['Elija Bodega o Tienda e ingrese el nombre.', 'Al comprar, elija en cuál se guarda.', 'Para mover mercadería entre ellas, use Traslado.'] },
  { id: 'banco', titulo: 'Agregar una cuenta de banco', que: 'Para pagar o cobrar con transferencia, cheque o depósito.', href: RUTA_CUENTAS_DINERO, accion: 'Cuentas de dinero',
    pasos: ['Presione «Agregar cuenta» y elija Banco.', 'Ingrese el banco, los últimos 4 números y cuánto tiene hoy.', 'Al pagar una compra, elija esa cuenta.'] },
  { id: 'equipo', titulo: 'Dar acceso a una persona', que: 'Cada quien entra con su teléfono y su PIN.', href: RUTA_MIEMBROS, accion: 'Miembros',
    pasos: ['Cajero: vende y cobra.', 'Bodeguero: recibe compras y cuenta mercadería.', 'Gerente: administra casi todo. Contador: consulta reportes.'] },
];
