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
  PAGO_MAYOR_A_LA_DEUDA: 'El pago pasa de lo que se le debe. Vuelva a cargar la cuenta y revise el monto.',
  CAJA_DE_OTRO: 'Esa caja tiene abierto el turno de otra persona. Pague desde su caja o desde un banco.',
  METODO_NO_VA_CON_CUENTA: 'Del cajón solo sale efectivo; de un banco, transferencia, depósito o cheque.',
  REPARTO_INVALIDO: 'Revise las facturas elegidas: alguna ya no tiene saldo o el monto pasa de lo que debe.',
  REPARTO_NO_CUADRA: 'Lo repartido en las facturas no da el total del pago. Revíselo.',
  PAGO_YA_ANULADO: 'Ese pago ya estaba anulado.',
  // Confirmación de transferencias (41).
  YA_CONFIRMADA: 'Esa transferencia ya se dio por recibida. Vuelva a cargar la lista.',
  NOTA_LARGA: 'La nota es muy larga: déjela en 300 letras o menos.',
  ESTADO_INVALIDO: 'Seleccione si llegó o no llegó.',
  CLAVE_REQUERIDA: 'No se pudo identificar este intento. Cierre la ventana y vuelva a probar.',
};
