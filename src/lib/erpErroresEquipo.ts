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
  SOLO_DUENO_EQUIPO: 'Acción reservada al Dueño. Solo puede administrar a su equipo y otorgar permisos que usted ya tiene.',
  YA_TIENE_EMPRESA: 'Su cuenta ya tiene una empresa registrada.',
  CORREO_SIN_CONFIRMAR: 'Confirme su correo electrónico antes de registrar su empresa.',
  CUENTA_DE_PERSONAL: 'Esta cuenta pertenece al personal de una empresa. Utilice una cuenta con correo electrónico.',
  REGISTRO_LIMITE: 'Se alcanzó el límite de registros del día. Intente nuevamente mañana.',
  USUARIO_NO_EXISTE: 'No hay una cuenta confirmada con {detalle}. Solicite que se registre en EVI con ese correo y confirme el enlace que le llega.',
  NO_PODES_QUITARTE_DUENO: 'No puede quitarse a usted mismo el rol de Dueño.',
  MIEMBRO_NO_EXISTE: 'Esa persona no tiene ese rol en la empresa.',
  ROL_INVALIDO: 'Ese rol no se puede dar aquí.',
  DATO_INVALIDO: 'Faltó un dato. Vuelva a intentar.',
  DUENO_PUEDE_TODO: 'El Dueño siempre tiene todos los permisos.',
  PERMISO_INVALIDO: 'Ese permiso no existe.',
  NO_ES_PERSONAL: 'Solo se cambia el PIN al personal que creó esta empresa.',
  TELEFONO_EN_USO: 'Ese teléfono ya tiene una cuenta de personal. Utilice otro número.',
  PIN_DEBIL: 'Ese PIN es muy fácil de adivinar. Seleccione otro (no 123456 ni 111111).',
  SIN_LLAVE_SERVIDOR: 'Falta configurar el servidor para crear personal. Avise a quien administra EVI.',
  DEMASIADOS_INTENTOS: 'Hubo demasiados intentos seguidos. Espere unos minutos y vuelva a probar.',
  PERSONAL_A_MEDIAS: 'La cuenta quedó a medias. Avise a quien administra EVI antes de volver a intentar con ese teléfono.',
};
