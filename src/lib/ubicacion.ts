/**
 * ubicacion.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Pedir la ubicación al teléfono, una vez y solo cuando se marca.
 *
 * POR QUÉ EXISTE: Una página web no puede leerla con EVI cerrado. Si la persona
 *            no la permite o no hay señal, devuelve null y se marca igual.
 *
 * USADO EN:   hooks/useMiJornada.ts, components/erp/sueldos/HojaUbicacion.tsx
 * ---------------------------------------------------------------
 */
import type { Ubicacion } from '@/types/jornada';

const ESPERA_MS = 12_000;

export function pedirUbicacion(): Promise<Ubicacion | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return Promise.resolve(null);
  return new Promise((resolver) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolver({ lat: coords.latitude, lng: coords.longitude, accuracy: Math.round(coords.accuracy) }),
      () => resolver(null),
      { enableHighAccuracy: true, timeout: ESPERA_MS, maximumAge: 0 },
    );
  });
}

// Para comprobar en segundo plano sin que aparezca la pregunta del navegador.
export async function ubicacionPermitida(): Promise<boolean> {
  try {
    return (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted';
  } catch {
    return false;
  }
}
