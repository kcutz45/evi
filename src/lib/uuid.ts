/**
 * uuid.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Generar un identificador único (UUID v4) para las claves
 *            de idempotencia y las filas nuevas de los formularios.
 *
 * POR QUÉ EXISTE: crypto.randomUUID solo existe en páginas seguras
 *            (https o localhost). Al probar la app desde el celular por
 *            la red local (http://192.168…:3000) no está y la pantalla se
 *            caía. crypto.getRandomValues sí existe ahí, y es igual de
 *            aleatorio.
 *
 * USADO EN:   hooks/*, lib/*, services/telemetryService.ts, app/demo/*
 * ---------------------------------------------------------------
 */
const BYTES_UUID = 16;
const BASE_HEX = 16;
// Versión 4 en el byte 6 y variante RFC 4122 en el byte 8.
const MASCARA_VERSION = 0x0f;
const VERSION_4 = 0x40;
const MASCARA_VARIANTE = 0x3f;
const VARIANTE_RFC = 0x80;
const CORTES = [8, 12, 16, 20];

export function nuevoUuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(BYTES_UUID));
  b[6] = ((b[6] ?? 0) & MASCARA_VERSION) | VERSION_4;
  b[8] = ((b[8] ?? 0) & MASCARA_VARIANTE) | VARIANTE_RFC;
  const hex = Array.from(b, (n) => n.toString(BASE_HEX).padStart(2, '0')).join('');
  const partes = [0, ...CORTES].map((desde, i) => hex.slice(desde, CORTES[i] ?? hex.length));
  return partes.join('-');
}
