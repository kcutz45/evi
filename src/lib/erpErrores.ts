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

const MENSAJES: Record<string, string> = {
  SIN_SESION: 'Tu sesión venció. Volvé a entrar.',
  SIN_PERMISO: 'Tu rol no permite hacer esto en esta empresa.',
  SOLO_DUENO: 'Solo el Dueño puede hacer esto.',
  EXISTENCIA_INSUFICIENTE: 'No hay suficiente existencia para completar esto.',
  LOTE_REQUERIDO: 'Este producto controla vencimiento: anotá el lote y la fecha.',
  LOTE_VENCIDO: 'Ese lote ya venció y no se puede vender.',
  LOTE_BLOQUEADO: 'Ese lote está bloqueado y no se puede vender.',
  LOTE_INVALIDO: 'El lote no corresponde a este producto.',
  CAJA_CERRADA: 'Abrí la caja antes de vender.',
  CAJA_YA_ABIERTA: 'Esta caja ya tiene un turno abierto.',
  PRECIO_NO_DEFINIDO: 'Ese producto no tiene precio. Pedile al Gerente que lo ponga.',
  TOTAL_NO_COINCIDE: 'Los precios cambiaron. Revisá el total y volvé a confirmar.',
  PAGO_INCOMPLETO: 'Falta cobrar parte del total.',
  CREDITO_SIN_CLIENTE: 'Para dar crédito elegí un cliente con NIT.',
  REQUIERE_AUTORIZACION: 'Esto necesita autorización. Pedila y esperá la respuesta.',
  AUTORIZACION_NO_COINCIDE: 'La venta cambió después de autorizarse. Pedí una autorización nueva.',
  FUERA_DE_TU_LIMITE: 'Esto pasa tu límite. Le toca al Dueño autorizarlo.',
  NO_PUEDE_AUTORIZARSE: 'No podés autorizar algo que vos mismo pediste.',
  PERIODO_CERRADO: 'Ese mes ya está cerrado.',
  CLAVE_REUTILIZADA: 'Este formulario ya se envió con otros datos. Abrilo de nuevo.',
  FACTURA_DUPLICADA: 'Esa factura del proveedor ya está registrada.',
  UBICACION_NO_VENDIBLE: 'Desde esa ubicación no se vende.',
};

const GENERAL = 'No se pudo completar. Intentá de nuevo.';
const CODIGO = /^([A-Z_]{3,}):/;

// Si no hay internet, supabase-js lanza TypeError("Failed to fetch").
function esSinConexion(err: unknown): boolean {
  return err instanceof TypeError && /fetch/i.test(err.message);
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

export function mensajeErp(err: unknown, porDefecto = GENERAL): string {
  if (esSinConexion(err)) return 'Sin conexión. Revisá el internet y volvé a intentar.';
  const codigo = codigoErp(err);
  return (codigo && MENSAJES[codigo]) || porDefecto;
}
