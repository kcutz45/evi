/**
 * erpErroresPedidos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Mensajes de los errores de pedidos de clientes y ventas por
 *            recaudar (58_pedidos_por_recaudar.sql), y de la compra en ruta
 *            a proveedores (60_compra_en_ruta.sql).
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
  PAGO_MAYOR_AL_TOTAL: 'El pago pasa de lo que falta cobrar.',
};
