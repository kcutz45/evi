/**
 * erpErroresEquipo.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Mensajes de los errores del equipo de la empresa
 *            (36_miembros.sql, 37_personal_pin.sql y la ruta
 *            /api/erp/personal).
 *
 * POR QUÉ EXISTE: erpErrores.ts llegó al tope de líneas; se suman aquí.
 *
 * USADO EN:   lib/erpErrores.ts
 * ---------------------------------------------------------------
 */
export const MENSAJES_EQUIPO: Record<string, string> = {
  SOLO_DUENO_GENERAL: 'Solo el dueño de la cuenta puede hacer esto con un Dueño.',
  USUARIO_NO_EXISTE: 'No hay una cuenta confirmada con {detalle}. Pedile que se registre en EVI con ese correo y confirme el enlace que le llega.',
  NO_PODES_QUITARTE_DUENO: 'No te podés quitar a vos mismo el rol de Dueño.',
  MIEMBRO_NO_EXISTE: 'Esa persona no tiene ese rol en la empresa.',
  ROL_INVALIDO: 'Ese rol no se puede dar aquí.',
  DATO_INVALIDO: 'Faltó un dato. Volvé a intentar.',
  PERMISO_INVALIDO: 'Ese permiso no existe.',
  NO_ES_PERSONAL: 'Solo se cambia el PIN al personal que creó esta empresa.',
  TELEFONO_EN_USO: 'Ese teléfono ya tiene una cuenta de personal. Usá otro número.',
  PIN_DEBIL: 'Ese PIN es muy fácil de adivinar. Elegí otro (no 123456 ni 111111).',
  SIN_LLAVE_SERVIDOR: 'Falta configurar el servidor para crear personal. Avisale a quien administra EVI.',
  DEMASIADOS_INTENTOS: 'Hubo demasiados intentos seguidos. Esperá unos minutos y volvé a probar.',
  PERSONAL_A_MEDIAS: 'La cuenta quedó a medias. Avisale a quien administra EVI antes de volver a intentar con ese teléfono.',
};
