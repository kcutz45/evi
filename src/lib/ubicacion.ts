/**
 * ubicacion.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Pedir la ubicación al teléfono, solo en el momento en que se usa.
 *
 * POR QUÉ EXISTE: La primera lectura suele ser imprecisa: se espera unos segundos
 *            una mejor y se deja de leer. Si el GPS no responde (bajo techo), se
 *            intenta con la red. Si falla, dice por qué, para poder resolverlo.
 *
 * USADO EN:   hooks/useMiJornada.ts, components/erp/sueldos/HojaUbicacion.tsx
 * ---------------------------------------------------------------
 */
import type { Ubicacion } from '@/types/jornada';

// permiso: la negó o está bloqueada. senal: hay permiso, pero el teléfono no la dio.
export type FallaUbicacion = 'permiso' | 'senal' | 'navegador';
export type LecturaUbicacion = { u: Ubicacion; falla: null } | { u: null; falla: FallaUbicacion };

const ESPERA_MS = 15_000;
// Desde la primera lectura, cuánto se espera una más precisa.
const MEJORAR_MS = 7_000;
// Con esto ya es suficiente: no se sigue leyendo.
export const PRECISION_BUENA_M = 20;

const leida = ({ coords }: GeolocationPosition): LecturaUbicacion =>
  ({ u: { lat: coords.latitude, lng: coords.longitude, accuracy: Math.round(coords.accuracy) }, falla: null });
const fallo = (e: GeolocationPositionError): LecturaUbicacion => ({ u: null, falla: e.code === e.PERMISSION_DENIED ? 'permiso' : 'senal' });

function conGps(): Promise<LecturaUbicacion> {
  return new Promise((resolver) => {
    let mejor: LecturaUbicacion | null = null;
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const terminar = (r: LecturaUbicacion) => { navigator.geolocation.clearWatch(lector); clearTimeout(reloj); resolver(r); };
    const lector = navigator.geolocation.watchPosition((p) => {
      const nueva = leida(p);
      if (!mejor?.u || (nueva.u && nueva.u.accuracy < mejor.u.accuracy)) mejor = nueva;
      if (mejor.u && mejor.u.accuracy <= PRECISION_BUENA_M) { terminar(mejor); return; }
      reloj ??= setTimeout(() => { if (mejor) terminar(mejor); }, MEJORAR_MS);
    }, (e) => terminar(mejor ?? fallo(e)), { enableHighAccuracy: true, timeout: ESPERA_MS, maximumAge: 0 });
  });
}

const conRed = () => new Promise<LecturaUbicacion>((resolver) => {
  navigator.geolocation.getCurrentPosition((p) => resolver(leida(p)), (e) => resolver(fallo(e)), { enableHighAccuracy: false, timeout: ESPERA_MS, maximumAge: 0 });
});

export async function pedirUbicacion(): Promise<LecturaUbicacion> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return { u: null, falla: 'navegador' };
  const gps = await conGps();
  return gps.falla === 'senal' ? conRed() : gps;
}

// Para comprobar en segundo plano sin que aparezca la pregunta del navegador.
export async function ubicacionPermitida(): Promise<boolean> {
  try {
    return (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted';
  } catch {
    return false;
  }
}
