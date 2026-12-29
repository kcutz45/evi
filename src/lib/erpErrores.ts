/**
 * erpErrores.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Traduce los errores del servidor del ERP
 *            ("EXISTENCIA_INSUFICIENTE: …") a un mensaje claro en
 *            español de Guatemala.
 *
 * POR QUÉ EXISTE: Las reglas las hace cumplir la base (supabase/erp);
 *            la pantalla solo tiene que explicar qué pasó y qué hacer.
 *            Un código nuevo sin traducción muestra un mensaje general.
 *
 * USADO EN:   services/erp/*
 * ---------------------------------------------------------------
 */
import { MENSAJES_CATALOGO } from './erpErroresCatalogo';
import { MENSAJES_EQUIPO } from './erpErroresEquipo';
import { MENSAJES_FIADO } from './erpErroresFiado';
import { MENSAJES_PEDIDOS } from './erpErroresPedidos';
import { MENSAJES_POR_PAGAR } from './erpErroresPorPagar';

const MENSAJES: Record<string, string> = {
  SIN_SESION: 'Su sesión venció. Vuelva a entrar.',
  SIN_PERMISO: 'Su rol no permite hacer esto en esta empresa.',
  SOLO_DUENO: 'Solo el Dueño puede hacer esto.',
  ...MENSAJES_CATALOGO,
  ...MENSAJES_EQUIPO,
  EXISTENCIA_INSUFICIENTE: 'No hay suficiente existencia para completar esto.',
  LOTE_REQUERIDO: 'Este producto controla vencimiento: ingrese el lote y la fecha.',
  LOTE_VENCIDO: 'Ese lote ya venció y no se puede vender.',
  LOTE_BLOQUEADO: 'Ese lote está bloqueado y no se puede vender.',
  LOTE_INVALIDO: 'El lote no corresponde a este producto.',
  LOTE_FECHA_DISTINTA: 'El lote {detalle} ya existe con otra fecha de vencimiento. Revise la fecha.',
  MOTIVO_REQUERIDO: 'Ingrese el motivo: queda en el historial.',
  IVA_YA_SEPARADO: 'Esa factura ya tiene su IVA separado.',
  IVA_NO_APLICA: 'El total es muy pequeño para separarle IVA.',
  PROVEEDOR_SIN_IVA: 'El proveedor no está como régimen general. Cámbielo en Proveedores y vuelva a intentar.',
  DOCUMENTO_VACIO: 'Agregue al menos un producto.',
  UBICACION_INVALIDA: 'Seleccione una ubicación válida (y distinta en un traslado).',
  FECHA_INVALIDA: 'Revise la fecha: {detalle}.',
  LINEA_INVALIDA: 'Hay una cantidad que no es válida.',
  CAJA_CERRADA: 'Abra la caja antes de vender.',
  CAJA_YA_ABIERTA: 'Esta caja ya tiene un turno abierto.',
  PRECIO_NO_DEFINIDO: 'Ese producto no tiene precio. Solicite al Gerente que lo ponga.',
  TOTAL_NO_COINCIDE: 'Los precios cambiaron. Revise el total y vuelva a confirmar.',
  LISTA_NO_AUTORIZADA: 'Los precios de este cliente cambiaron. Selecciónelo de nuevo y revise el total.',
  PAGO_INCOMPLETO: 'Falta cobrar parte del total.',
  CREDITO_SIN_CLIENTE: 'Para dar crédito seleccione un cliente con NIT.',
  AUTORIZACION_NO_COINCIDE: 'La venta cambió después de autorizarse. Solicite una autorización nueva.',
  FUERA_DE_TU_LIMITE: 'Esto pasa su límite. Requiere autorización del Dueño.',
  NO_PUEDE_AUTORIZARSE: 'No puede autorizar algo que usted mismo solicitó.',
  PERIODO_CERRADO: 'Ese mes ya está cerrado.',
  PERIODO_INVALIDO: 'Ese mes no existe ({detalle}).',
  CLAVE_REUTILIZADA: 'Este formulario ya se envió con otros datos. Ábralo de nuevo.',
  PROVEEDOR_INVALIDO: 'Ese proveedor no existe o está archivado.',
  LOTE_YA_COMPLETO: 'Ese lote ya tiene código ({detalle}).',
  LOTE_REPETIDO: 'El lote {detalle} ya existe en este producto. Revise el código.',
  RECEPCION_VACIA: 'Agregue al menos un producto recibido.',
  FACTURA_DUPLICADA: 'Esa factura del proveedor ya está registrada.',
  TOTALES_NO_CUADRAN: 'Los montos de la factura no coinciden. Revise el total y el descuento.',
  FACTURA_SIN_RECEPCION: 'Seleccione la recepción de esta compra.',
  RECEPCION_INVALIDA: 'Una de las recepciones no es de este proveedor o ya no está confirmada.',
  RECEPCION_YA_FACTURADA: 'Esa recepción ya tiene su compra registrada. Vuelva a cargar la pantalla.',
  // 21_compra_simple.sql y pagos (11).
  DOCUMENTO_INVALIDO: 'Falta el número del documento o ya no existe.',
  DOCUMENTO_YA_COMPLETO: 'Ese documento ya tiene número ({detalle}).',
  // 27_anular_compra.sql.
  ENTREGA_YA_ANULADA: 'Esa entrega ya estaba anulada. Vuelva a cargar la pantalla.',
  ENTREGA_CON_COMPRA: 'La entrega {detalle} tiene otra compra registrada: anule esa compra primero.',
  ENTREGA_YA_USADA: 'Parte de la entrega {detalle} ya se vendió o se movió: no se puede anular. Registre una devolución al proveedor.',
  PEDIDO_COMPLETO: 'El pedido {detalle} ya se recibió completo.',
  PEDIDO_VACIO: 'Agregue al menos un producto al pedido.',
  PEDIDO_INVALIDO: 'Ese pedido no existe o es de otro proveedor.',
  PEDIDO_CERRADO: 'El pedido {detalle} ya está cerrado: reciba sin pedido o haga uno nuevo.',
  LINEA_REPETIDA: 'Producto duplicado en el pedido con la misma presentación. Déjelo en una sola línea.',
  LINEA_PEDIDO_INVALIDA: 'Una línea no coincide con el pedido. Vuelva a abrir la entrega desde el pedido.',
  COMPRA_YA_ANULADA: 'Esa compra ya estaba anulada. Vuelva a cargar la pantalla.',
  COMPRA_CON_NOTAS: 'Esa compra tiene notas de crédito del proveedor: no se puede anular.',
  PAGO_COMPARTIDO: 'Un pago de esta compra también cubrió otras compras o quedó como anticipo: no se puede anular sola.',
  TURNO_CERRADO: 'La caja de esa operación ya cerró: no se puede anular ni modificar.',
  PAGO_INVALIDO: 'Revise el monto del pago.',
  ABONO_INVALIDO: 'El pago supera el saldo pendiente. Vuelva a cargar la pantalla.',
  ABONOS_MAYORES_AL_PAGO: 'Lo repartido es mayor al pago.',
  BOLETA_DUPLICADA: 'Esa boleta o referencia ya se registró en esa cuenta.',
  CUENTA_DINERO_INVALIDA: 'Esa caja o cuenta no existe o está archivada.',
  CUENTA_INVALIDA: 'Revise la cuenta: {detalle}.',
  CUENTA_DUPLICADA: 'Ya tiene una cuenta llamada «{detalle}».',
  MOVIMIENTO_INVALIDO: 'Revise el movimiento: {detalle}.',
  SALDO_INSUFICIENTE: 'Saldo insuficiente en {detalle}. Verifique el monto o registre un ingreso.',
  UBICACION_NO_VENDIBLE: 'Desde esa ubicación no se vende.',
  // Punto de venta y caja (10_rpc_ventas_caja.sql, 31_punto_venta.sql).
  CAJA_INVALIDA: 'Esa caja no existe o está archivada.',
  CAJA_SIN_UBICACION: 'La caja no tiene una ubicación de venta asignada. Solicite al Dueño que la configure.',
  CAJA_NO_CERRADA: 'El turno sigue abierto. Vuelva a cargar la pantalla.',
  CUADRE_POR_OTRA_PERSONA: 'La conciliación de su caja corresponde al Dueño o al Gerente.',
  DENOMINACION_INVALIDA: 'Revise el conteo: hay un billete o moneda que no existe ({detalle}).',
  VENTA_VACIA: 'Agregue al menos un producto a la venta.',
  VENTA_NO_ANULABLE: 'Esa venta ya está anulada o no existe. Vuelva a cargar la pantalla.',
  VENTA_CON_ABONOS: 'Esa venta tiene abonos: anúlelos primero.',
  PRECIO_MAYOR_A_LISTA: 'El precio de la línea {detalle} pasa el de lista. Revíselo.',
  PAGO_MAYOR_AL_TOTAL: 'El cobro supera el total: el cambio no se registra como pago.',
  EFECTIVO_A_OTRA_CAJA: 'El efectivo solo puede entrar al cajón de esta caja.',
  VARIANTE_INVALIDA: 'Un producto de la venta ya no está disponible (línea {detalle}).',
  CLIENTE_INVALIDO: 'Ese cliente no existe o está archivado.',
  // Venta por producto madre (32_venta_por_madre.sql).
  SABOR_INVALIDO: 'Un sabor de la venta ya no está disponible. Quítelo y agréguelo de nuevo.',
  CAJA_SURTIDA_INCOMPLETA: 'Una presentación surtida está incompleta ({detalle}). Revise los sabores.',
  // Catálogo (14_rpc_catalogo.sql). {detalle} = lo que manda el servidor.
  CODIGO_EN_USO: 'Ese código de barras ya es de «{detalle}».',
  UNIDAD_INVALIDA: 'Esa unidad no va con este tipo de producto.',
  SIN_PRESENTACIONES: 'Agregue al menos una presentación.',
  TIPO_NO_DISPONIBLE: 'Ese tipo de producto no está disponible.',
  CATEGORIA_INVALIDA: 'Esa categoría no existe o está archivada.',
  // Categorías (17_rpc_categorias.sql).
  CATEGORIA_REPETIDA: 'Ya hay una categoría «{detalle}» en ese lugar.',
  CATEGORIA_NIVEL: 'Solo hay dos niveles: categoría y subcategoría.',
  CATEGORIA_ARCHIVADA: 'Primero recupere la categoría «{detalle}».',
  PRODUCTO_INVALIDO: 'Ese producto no es de esta empresa.',
  // Variantes y costo estimado (45).
  VARIANTE_REPETIDA: 'Ya hay una variante «{detalle}» en este producto.',
  VARIANTE_NO_EXISTE: 'Esa variante ya no existe.',
  COSTO_INVALIDO: 'Ingrese un costo de 0 o más.',
  COSTO_CON_EXISTENCIA: 'Este producto ya tiene existencia: su costo se calcula con las compras.',
  // Códigos y etiquetas (18_rpc_codigos_etiquetas.sql).
  CODIGO_INVALIDO: 'Ese código no se puede usar: solo letras sin tilde, números y signos comunes (4 a 64).',
  SIN_ETIQUETAS: 'Agregue al menos una etiqueta.',
  ETIQUETAS_INVALIDAS: 'Revise las etiquetas: de 1 a 500 por código, y que el código siga vigente.',
  PRECIO_INVALIDO: 'Revise las cantidades y los precios: no pueden ser negativos ni quedar vacíos.',
  // Precios y listas (16_rpc_precios.sql).
  LISTA_INVALIDA: 'Esa lista de precios no existe o está archivada.',
  LISTA_REPETIDA: 'Ya hay una lista que se llama «{detalle}».',
  LISTA_PRINCIPAL: 'La lista principal no se puede archivar.',
  NOMBRE_REQUERIDO: 'Ingrese un nombre.',
  PRESENTACION_INVALIDA: 'Esa presentación ya no existe.',
  ESCALAS_INVALIDAS: 'Hay demasiadas escalas para esta presentación.',
  ESCALA_REPETIDA: 'Hay dos precios para la misma cantidad.',
  ESCALA_SIN_BASE: 'La lista principal necesita el precio “desde 1”.',
  PRECIO_BAJO_COSTO: 'Q{detalle} queda por debajo del costo. Es una liquidación y requiere autorización.',
  // 33_combos.sql
  COMBO_NO_ACTIVO: 'Ese combo ya no está activo. Quítelo del ticket.',
  COMBO_PAPEL_INVALIDO: 'Una línea del combo no es ni pagada ni regalo.',
  COMBO_NO_INCLUYE: 'Ese producto no pertenece al combo.',
  COMBO_REGALO_CON_PRECIO: 'El regalo de un combo va a Q0.00.',
  COMBO_INCOMPLETO: 'El combo no está completo: revise las unidades pagadas y de regalo.',
  COMBO_TOPE_VENTA: 'Ese combo tiene un máximo por venta.',
  COMBO_SIN_REGALOS: 'No quedan regalos disponibles para ese combo.',
  COMBO_PRECIO_DISTINTO: 'El precio del combo no coincide. Quítelo y vuelva a agregarlo.',
  COMBO_AGOTADO: 'Ese combo alcanzó su límite de ventas.',
  COMBO_INVALIDO: 'Revise el combo: nombre, unidades pagadas y el regalo o el precio.',
  COMBO_PRODUCTO_INVALIDO: 'Uno de los productos del combo ya no se vende.',
  COMBO_SIN_PRODUCTOS: 'Seleccione qué productos se pagan (y cuáles van de regalo).',
  COMBO_NO_EDITABLE: 'Pause el combo antes de cambiarlo.',
  COMBO_ESTADO_INVALIDO: 'El combo no puede pasar a ese estado.',
  COMBO_CUPO_INVALIDO: 'El cupo de regalos no puede quedar en negativo.',
  ...MENSAJES_FIADO,
  ...MENSAJES_PEDIDOS,
  ...MENSAJES_POR_PAGAR,
};

const GENERAL = 'No se pudo completar. Intente de nuevo.';
const CODIGO = /^([A-Z_]{3,}):\s*([\s\S]*)$/;

// Si no hay internet, supabase-js lanza TypeError("Failed to fetch").
function esSinConexion(err: unknown): boolean {
  // supabase-js a veces lo entrega como objeto: «TypeError: Failed to fetch» («Load failed» en iPhone).
  return /failed to fetch|networkerror|load failed|fetch failed/i.test(textoDe(err));
}

function textoDe(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const { message } = err as { message: unknown };
    return typeof message === 'string' ? message : '';
  }
  return '';
}

export function codigoErp(err: unknown): string | null {
  return CODIGO.exec(textoDe(err))?.[1] ?? null;
}

// Lo que viene después del código: «REQUIERE_AUTORIZACION: credito» → 'credito'.
export function detalleErp(err: unknown): string | null {
  return CODIGO.exec(textoDe(err))?.[2]?.trim() || null;
}

// PGRST202: la app llama a una función que la base todavía no tiene
// (falta correr un archivo de supabase/erp en el SQL Editor).
function esFuncionFaltante(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && (err as { code: unknown }).code === 'PGRST202';
}

export function mensajeErp(err: unknown, porDefecto = GENERAL): string {
  if (esSinConexion(err)) return 'Sin conexión. Verifique su internet y vuelva a intentar.';
  if (esFuncionFaltante(err)) return 'La base de datos no está al día: falta correr un archivo SQL en Supabase.';
  const codigo = codigoErp(err);
  // Un mismo código puede tener texto propio según su detalle.
  const plantilla = codigo ? MENSAJES[`${codigo}:${detalleErp(err) ?? ''}`] ?? MENSAJES[codigo] : undefined;
  // Sin texto propio se da el código: con él se puede averiguar la causa.
  if (!plantilla) return codigo ? `${porDefecto} Código: ${codigo}.` : porDefecto;
  return plantilla.replace('{detalle}', CODIGO.exec(textoDe(err))?.[2]?.trim() ?? '');
}
