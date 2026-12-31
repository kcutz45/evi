/**
 * erpErroresPorPagar.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Mensajes de los errores de cuentas por pagar: pagar a un
 *            proveedor, su permiso y anular un pago (39_cuentas_por_pagar.sql).
 *
 * POR QUÉ EXISTE: erpErrores.ts llegó al tope de líneas; se suman aquí.
 *            Ningún código se repite con los del fiado (los de autorización
 *            se comparten con su texto).
 *
 * USADO EN:   lib/erpErrores.ts
 * ---------------------------------------------------------------
 */
export const MENSAJES_POR_PAGAR: Record<string, string> = {
  NECESITA_PERMISO: 'Este pago pasa de su límite: solicite el permiso del Dueño desde Proveedores → Créditos activos.',
  PAGO_MAYOR_A_LA_DEUDA: 'El pago supera el saldo pendiente. Vuelva a cargar la cuenta y revise el monto.',
  CAJA_DE_OTRO: 'Esa caja tiene abierto el turno de otra persona. Pague desde su caja o desde un banco.',
  METODO_NO_VA_CON_CUENTA: 'Del cajón solo sale efectivo; de un banco, transferencia, depósito o cheque.',
  REPARTO_INVALIDO: 'Revise las facturas elegidas: alguna no tiene saldo o el monto lo supera.',
  REPARTO_NO_CUADRA: 'Lo repartido en las facturas no da el total del pago. Revíselo.',
  TURNO_NO_ALCANZA: 'El turno abierto de {detalle} no tiene ese efectivo. Cierre el turno para mover el resto.',
  FONDOS_ELIJA_CUENTA: 'Seleccione de qué cuenta salen los fondos.',
  // Gastos (68).
  GASTO_INVALIDO: 'Revise el gasto: {detalle}.',
  GASTO_YA_ANULADO: 'Ese gasto ya estaba anulado.',
  GASTO_SIN_TURNO: 'Pague desde la caja de su turno abierto.',
  GASTO_FIJO_INVALIDO: 'Ese gasto fijo ya no existe. Vuelva a cargar la pantalla.',
  GASTO_FIJO_YA_PAGADO: 'El pago de {detalle} para esa fecha ya está registrado. Vuelva a cargar la pantalla.',
  CATEGORIA_GASTO_REPETIDA: 'La categoría «{detalle}» ya existe en otro tipo de gasto.',
  // Sueldos (69).
  EMPLEADO_INVALIDO: 'Ese empleado ya no está en la lista. Vuelva a cargar la pantalla.',
  EMPLEADO_REPETIDO: 'Ya existe un empleado con el nombre {detalle}.',
  EMPLEADO_CON_DIAS: '{detalle} tiene días pendientes. Páguelos o márquelos como «No vino» antes de hacer este cambio.',
  SUELDO_INVALIDO: 'Revise los datos: {detalle}.',
  SUELDO_SIN_PENDIENTE: '{detalle} no tiene pagos pendientes.',
  SUELDO_CAMBIO: 'Los días o el sueldo de {detalle} cambiaron. Revise el monto e intente de nuevo.',
  USUARIO_YA_VINCULADO: 'Ese usuario ya está vinculado a otro empleado.',
  EMPLEADO_EN_JORNADA: '{detalle} tiene una entrada sin salida. Corríjala antes de hacer este cambio.',
  SIN_EMPLEADO: 'Su usuario no está vinculado a un empleado. Avise al encargado.',
  SIN_ENTRADA: 'No tiene una entrada abierta. Marque su entrada.',
  JORNADA_INVALIDA: 'Revise la jornada: {detalle}.',
  JORNADA_PROPIA: 'Sus horas las corrige otra persona.',
  UBICACION_INVALIDA: 'No fue posible usar esa ubicación. Intente de nuevo.',
  DIA_YA_PAGADO: 'Ese día de {detalle} ya está pagado.',
  ADELANTO_EXCEDIDO: 'El descuento supera el adelanto pendiente de {detalle} o lo que se paga.',
  ADELANTO_YA_DESCONTADO: 'Ese adelanto ya se descontó en un pago. Anule primero ese pago.',
  PAGO_YA_ANULADO: 'Ese pago ya estaba anulado.',
  // Confirmación de transferencias (41).
  YA_CONFIRMADA: 'Esa transferencia ya se dio por recibida. Vuelva a cargar la lista.',
  NOTA_LARGA: 'La nota es muy larga: déjela en 300 letras o menos.',
  ESTADO_INVALIDO: 'Seleccione si fue recibida o no.',
  CLAVE_REQUERIDA: 'No se pudo identificar este intento. Cierre la ventana y vuelva a probar.',
};
