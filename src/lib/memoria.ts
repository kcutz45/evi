/**
 * memoria.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Recuerda en este dispositivo lo último que se vio, para pintarlo
 *            al instante mientras llega lo nuevo.
 *
 * POR QUÉ EXISTE: El dueño pidió que el Dashboard abra rápido (28-dic-2026).
 *            Se borra al entrar y al salir de la cuenta, y no sirve entre
 *            versiones de EVI: un dato con forma vieja rompería la pantalla.
 *
 * USADO EN:   hooks/useAsyncData.ts (vía `recordar`), hooks/useAuth.ts, services/authService.ts,
 *             components/auth/CuentaConfirmada.tsx
 * ---------------------------------------------------------------
 */
const PREFIJO = 'evi-memoria:';
// La pone next.config.mjs: cambia en cada publicación.
const VERSION = process.env.NEXT_PUBLIC_VERSION ?? '';
const HORAS_VIGENTE = 24;
const MS_POR_HORA = 3_600_000;

// Al salir se cierra: una consulta que llega tarde no deja datos de quien ya salió.
let cerrada = false;

interface Guardado<T> { version: string; cuando: number; dato: T }

export function leerMemoria<T>(clave: string): T | null {
  try {
    const texto = window.localStorage.getItem(PREFIJO + clave);
    if (!texto) return null;
    const g = JSON.parse(texto) as Guardado<T>;
    if (g.version === VERSION && Date.now() - g.cuando < HORAS_VIGENTE * MS_POR_HORA) return g.dato;
    window.localStorage.removeItem(PREFIJO + clave);
  } catch { /* sin almacenamiento o dañado: se espera la respuesta normal */ }
  return null;
}

export function guardarMemoria<T>(clave: string, dato: T): void {
  if (cerrada) return;
  try {
    window.localStorage.setItem(PREFIJO + clave, JSON.stringify({ version: VERSION, cuando: Date.now(), dato } satisfies Guardado<T>));
  } catch { /* lleno o bloqueado: la próxima vez solo tarda un poco más */ }
}

/** Entra alguien: empieza sin nada de quien usó antes este dispositivo. */
export function abrirMemoria(): void {
  cerrada = false;
  borrarMemoria();
}

/** Sale: se borra y no se guarda nada más hasta que alguien entre o se recargue la página. */
export function cerrarMemoria(): void {
  cerrada = true;
  borrarMemoria();
}

export function borrarMemoria(): void {
  try {
    Object.keys(window.localStorage).filter((k) => k.startsWith(PREFIJO)).forEach((k) => window.localStorage.removeItem(k));
  } catch { /* sin almacenamiento no hay nada que borrar */ }
}
