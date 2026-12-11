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
  NECESITA_PERMISO: 'Este pago pasa de tu límite: pedí el permiso del Dueño desde Compras → Por pagar.',
  PAGO_MAYOR_A_LA_DEUDA: 'El pago pasa de lo que se le debe. Volvé a cargar la cuenta y revisá el monto.',
  CAJA_DE_OTRO: 'Esa caja tiene abierto el turno de otra persona. Pagá desde tu caja o desde un banco.',
  METODO_NO_VA_CON_CUENTA: 'Del cajón solo sale efectivo; de un banco, transferencia, depósito o cheque.',
  REPARTO_INVALIDO: 'Revisá las facturas elegidas: alguna ya no tiene saldo o el monto pasa de lo que debe.',
  REPARTO_NO_CUADRA: 'Lo repartido en las facturas no da el total del pago. Revisalo.',
  PAGO_YA_ANULADO: 'Ese pago ya estaba anulado.',
  // Confirmación de transferencias (41).
  YA_CONFIRMADA: 'Esa transferencia ya se dio por recibida. Volvé a cargar la lista.',
  NOTA_LARGA: 'La nota es muy larga: dejala en 300 letras o menos.',
  ESTADO_INVALIDO: 'Elegí si llegó o no llegó.',
  CLAVE_REQUERIDA: 'No se pudo identificar este intento. Cerrá la ventana y volvé a probar.',
};
