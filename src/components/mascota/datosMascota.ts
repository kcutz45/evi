/**
 * datosMascota.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Rutas de imágenes, dimensiones y textos formales de la
 *            mascota virtual flotante de EVI.
 *
 * POR QUÉ EXISTE: Centraliza los recursos y mensajes en un solo lugar
 *            para evitar texto y números mágicos repartidos entre
 *            componentes visuales.
 *
 * DEPENDE DE: —
 * USADO EN:   components/mascota/{AvatarMascota,GloboMascota,PanelAyudaMascota,MascotaFlotante}.tsx
 * ---------------------------------------------------------------
 */

export type EstadoMascota = 'reposo' | 'saludo' | 'guia';

export const ESTADOS_MASCOTA: readonly EstadoMascota[] = ['reposo', 'saludo', 'guia'];

export const IMAGENES_MASCOTA: Record<EstadoMascota, string> = {
  reposo: '/assets/mascota/gatita-reposo.png',
  saludo: '/assets/mascota/gatita-saludo.png',
  guia: '/assets/mascota/gatita-guia.png',
};

export const DIMENSION_MASCOTA = {
  ancho: 360,
  alto: 420,
} as const;

export const MENSAJE_SALUDO_MASCOTA = 'Todo está bajo control. ¿En qué le puedo ayudar?';

export const ID_PANEL_MASCOTA = 'panel-ayuda-mascota';

export const TEXTOS_MASCOTA = {
  abrir: 'Abrir ayuda rápida',
  cerrar: 'Cerrar ayuda rápida',
  tituloPanel: 'Ayuda rápida',
  subtituloPanel: 'Sus operaciones están en orden. Elija un acceso.',
  cerrarPanel: 'Cerrar panel de ayuda',
  notaSoporte: 'Presione Esc para cerrar en cualquier momento.',
} as const;
