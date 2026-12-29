/**
 * erpErroresFiado.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Mensajes de los errores de clientes, fiado, abonos y
 *            autorizaciones (38_fiado_clientes.sql).
 *
 * POR QUÉ EXISTE: erpErrores.ts llegó al tope de líneas; se suman aquí.
 *            Van después de los generales: los que se repiten aquí
 *            (crédito y autorización) reemplazan al texto viejo.
 *
 * USADO EN:   lib/erpErrores.ts
 * ---------------------------------------------------------------
 */
export const MENSAJES_FIADO: Record<string, string> = {
  CREDITO_SIN_CLIENTE: 'Para vender a crédito seleccione al cliente por su nombre (a Consumidor final no se le da crédito).',
  SIN_CREDITO: 'Este cliente no tiene crédito autorizado. El Dueño asigna el límite en Clientes.',
  'REQUIERE_AUTORIZACION:descuento': 'Ese precio es más bajo de lo que su rol permite. Solicite al Dueño que haga la venta.',
  VENTA_BAJO_COSTO: '{detalle} queda por debajo del costo. Suba el precio para cobrar.',
  'REQUIERE_AUTORIZACION:bajo_costo': 'Un precio quedó por debajo del costo del producto. Súbalo para poder vender.',
  REQUIERE_AUTORIZACION: 'Esto pasa del límite de su rol ({detalle}). Solicite al Dueño que lo haga.',
  CLIENTE_GENERICO: 'Consumidor final es el cliente de las ventas sin nombre: no se cambia ni se archiva.',
  NIT_REPETIDO: 'Ya hay un cliente con el NIT {detalle}. Búsquelo en la lista.',
  ABRI_CAJA_PARA_COBRAR: 'Para recibir efectivo abra su caja primero.',
  ABONO_MAYOR_A_LA_DEUDA: 'El abono supera el saldo pendiente. Vuelva a cargar la cuenta y revise el monto.',
  FALTA_REFERENCIA: 'Ingrese el número de la boleta o de la transferencia.',
  AUTORIZACION_NO_APROBADA: 'La autorización está {detalle} en Pendientes. Si la rechazaron, presione de nuevo para pedir otra.',
  AUTORIZACION_NO_PENDIENTE: 'Esa solicitud ya se decidió. Vuelva a cargar la lista.',
  AUTORIZACION_INVALIDA: 'Esa autorización no es de esta venta. Solicite una nueva.',
  AUTORIZACION_INSUFICIENTE: 'El monto autorizado es menor al crédito solicitado. Solicite una autorización nueva.',
};
