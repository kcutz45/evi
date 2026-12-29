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
  FALTA_NOTA: 'Escriba a quién se le entregó.',
  VENTA_NO_POR_RECAUDAR: 'Esa venta ya no está por recaudar. Vuelva a cargar la lista.',
  VENTA_YA_COBRADA: 'La venta {detalle} ya se cobró.',
  ABONO_INVALIDO: 'El monto pasa de lo que falta cobrar. Vuelva a cargar la lista.',
  PEDIDO_SIN_CLIENTE: 'Seleccione al cliente del pedido por su nombre.',
  PEDIDO_SIN_COMBOS: 'Los pedidos todavía no llevan combos.',
  PEDIDO_NO_EXISTE: 'No se encontró ese pedido.',
  PEDIDO_CERRADO: 'Ese pedido ya está {detalle}. Vuelva a cargar la lista.',
  ANTICIPO_MAYOR_AL_TOTAL: 'El anticipo pasa de lo que falta pagar.',
  FECHA_ENTREGA_INVALIDA: 'Elija una fecha de entrega desde hoy.',
  APARTADO_PARA_PEDIDO: 'Eso está apartado para un pedido. Entréguelo o cancele el pedido.',
  COMPRA_EN_RUTA: 'Esta compra viene en camino: recíbala desde Por recibir.',
  ENTREGA_CERRADA: '{detalle} ya no está por recibir. Vuelva a cargar la lista.',
  LLEGO_DE_MAS: 'Una cantidad pasa de lo que falta recibir. Vuelva a cargar la pantalla y revísela.',
  COMPRA_SIN_LLEGAR: 'No ha llegado nada de {detalle}: anule la compra desde Historial.',
  FALTANTE_VACIO: 'Indique al menos un producto que no llegó.',
  FALTANTE_DE_MAS: 'Una cantidad pasa de lo que falta recibir. Vuelva a cargar la pantalla y revísela.',
  FALTANTE_SIN_VALOR: 'Lo que falta es bonificación y no tiene costo: regístrelo como «No lo repone».',
  FALTANTE_INVALIDO: 'Elija qué hizo el proveedor con lo que falta.',
  FALTANTE_YA_DESHECHO: 'Ese registro ya estaba deshecho.',
  DEVOLUCION_MAYOR_A_LO_PAGADO: 'El proveedor no puede devolver más de lo que se le ha pagado de esta compra.',
  SALDO_YA_USADO: 'Ese saldo a favor ya se usó en otra compra: no se puede deshacer.',
  SALDO_INSUFICIENTE_PROVEEDOR: 'El saldo a favor no alcanza. Vuelva a cargar la cuenta.',
  PAGO_CON_DEVOLUCION: 'El proveedor ya devolvió parte de ese dinero: primero deshaga la devolución.',
  'COMPRA_CON_NOTAS:faltantes resueltos': 'Esta compra tiene un descuento o una devolución del proveedor. Deshágalo en la cuenta del proveedor y vuelva a intentar.',
  'CAJA_DE_OTRO:devolucion': 'Esa caja tiene abierto el turno de otra persona. Elija su caja o un banco.',
  PAGO_MAYOR_AL_TOTAL: 'El pago pasa de lo que falta cobrar.',
};
