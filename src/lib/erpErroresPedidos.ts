/**
 * erpErroresPedidos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Mensajes de los errores de pedidos de clientes y ventas por
 *            recaudar (58_pedidos_por_recaudar.sql), y de la compra en ruta
 *            a proveedores (60_compra_en_ruta.sql) y lo que no llegó (61).
 *
 * POR QUÉ EXISTE: erpErrores.ts llegó al tope de líneas.
 *
 * DEPENDE DE: nada
 * USADO EN:   lib/erpErrores.ts
 * ---------------------------------------------------------------
 */
export const MENSAJES_PEDIDOS: Record<string, string> = {
  SIN_PERMISO_POR_RECAUDAR: 'Su usuario no puede entregar sin cobrar. El Dueño puede darle ese permiso en Miembros.',
  FALTA_NOTA: 'Ingrese quién recibió la entrega.',
  VENTA_NO_POR_RECAUDAR: 'Esa venta ya no está por recaudar. Vuelva a cargar la lista.',
  VENTA_YA_COBRADA: 'La venta {detalle} ya se cobró.',
  ABONO_INVALIDO: 'El monto supera el saldo por cobrar. Vuelva a cargar la lista.',
  PEDIDO_SIN_CLIENTE: 'Seleccione al cliente del pedido por su nombre.',
  PEDIDO_SIN_COMBOS: 'Los pedidos no admiten combos.',
  PEDIDO_NO_EXISTE: 'No se encontró ese pedido.',
  PEDIDO_CERRADO: 'Ese pedido ya está {detalle}. Vuelva a cargar la lista.',
  ANTICIPO_MAYOR_AL_TOTAL: 'El anticipo supera el saldo pendiente.',
  FECHA_ENTREGA_INVALIDA: 'Elija una fecha de entrega desde hoy.',
  APARTADO_PARA_PEDIDO: 'Eso está apartado para un pedido. Entréguelo o cancele el pedido.',
  COMPRA_EN_RUTA: 'Esta compra viene en camino: recíbala desde Por recibir.',
  ENTREGA_CERRADA: '{detalle} ya no está por recibir. Vuelva a cargar la lista.',
  LLEGO_DE_MAS: 'Una cantidad supera lo pendiente de recibir. Vuelva a cargar la pantalla y revísela.',
  COMPRA_SIN_LLEGAR: 'No ha llegado nada de {detalle}: anule la compra desde Historial.',
  FALTANTE_VACIO: 'Indique al menos un producto faltante.',
  FALTANTE_DE_MAS: 'Una cantidad supera lo pendiente de recibir. Vuelva a cargar la pantalla y revísela.',
  FALTANTE_SIN_VALOR: 'El faltante es bonificación sin costo: regístrelo como «Pérdida».',
  FALTANTE_INVALIDO: 'Seleccione la resolución del faltante.',
  FALTANTE_YA_DESHECHO: 'Ese registro ya estaba deshecho.',
  NOTA_NO_APLICA: 'Este faltante no lleva nota de crédito: la compra no tiene factura o se registró como pérdida.',
  NOTA_YA_REGISTRADA: 'Este faltante ya tiene su nota de crédito registrada.',
  NOTA_SIN_NUMERO: 'Ingrese el número de la nota de crédito.',
  DEVOLUCION_MAYOR_A_LO_PAGADO: 'El proveedor no puede devolver más de lo que se le ha pagado de esta compra.',
  SALDO_YA_USADO: 'Ese saldo a favor ya se usó en otra compra: no se puede deshacer.',
  SALDO_INSUFICIENTE_PROVEEDOR: 'El saldo a favor no alcanza. Vuelva a cargar la cuenta.',
  PAGO_CON_DEVOLUCION: 'El proveedor ya reembolsó una parte: deshaga primero el reembolso.',
  'COMPRA_CON_NOTAS:faltantes resueltos': 'Esta compra tiene un descuento o una devolución del proveedor. Deshágalo en la cuenta del proveedor y vuelva a intentar.',
  'CAJA_DE_OTRO:devolucion': 'Esa caja tiene abierto el turno de otra persona. Elija su caja o un banco.',
  ARMADO_CERRADO: 'Este pedido ya se envió o se descartó. Revíselo en Pedidos.',
  ARMADO_CAMBIADO: 'Otra persona cambió este pedido. Ábralo de nuevo desde Pedidos para ver lo último.',
  ARMADO_REPETIDO: 'Ya hay un pedido sin enviar con este proveedor y visitador. Continúelo desde Pedidos.',
  VISITADOR_INVALIDO: 'Ese visitador ya no está con este proveedor. Elija otro.',
  PAGO_ANTES_DE_LLEGAR: 'La fecha de pago no puede ser antes de que llegue el pedido.',
  NOTA_LARGA: 'Utilice una nota más corta.',
  PAGO_MAYOR_AL_TOTAL: 'El pago supera el saldo por cobrar.',
};
