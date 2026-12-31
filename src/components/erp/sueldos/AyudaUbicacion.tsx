/**
 * AyudaUbicacion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Decir qué hacer cuando el teléfono no da la ubicación.
 *
 * POR QUÉ EXISTE: Si una vez se negó el permiso, el navegador ya no vuelve a
 *            preguntar: hay que permitirlo en sus ajustes (dueño, 30-dic-2026).
 *
 * DEPENDE DE: lib/ubicacion.ts
 * USADO EN:   ./HojaUbicacion.tsx, ../jornada/PantallaMiJornada.tsx
 * ---------------------------------------------------------------
 */
import type { FallaUbicacion } from '@/lib/ubicacion';

const TITULO: Record<FallaUbicacion, string> = {
  permiso: 'Este teléfono no tiene permitida la ubicación para EVI.',
  senal: 'El teléfono no encontró su ubicación.',
  navegador: 'Este navegador no da la ubicación.',
};

type Equipo = 'iphone' | 'android' | 'otro';

function equipo(): Equipo {
  const agente = navigator.userAgent;
  if (/iPhone|iPad/.test(agente)) return 'iphone';
  return /Android/.test(agente) ? 'android' : 'otro';
}

// Con los nombres que usa cada teléfono en español de Latinoamérica.
const PERMITIR: Record<Equipo, string[]> = {
  iphone: [
    'Abra Configuración, Privacidad y seguridad, Localización y actívela.',
    'En esa lista, toque «Sitios web de Safari»: elija «Al usar la app» y active «Ubicación precisa».',
    'En Configuración, Apps, Safari, Ubicación: elija «Preguntar». Si EVI aparece denegado, elija «Permitir».',
    'Cierre Safari por completo, abra EVI de nuevo e intente otra vez.',
  ],
  android: [
    'Encienda la ubicación del teléfono.',
    'En Chrome, toque el ícono a la izquierda de la dirección, luego «Permisos», y permita «Ubicación».',
    'Vuelva a cargar la página e intente de nuevo.',
  ],
  otro: ['Toque el ícono a la izquierda de la dirección y permita la ubicación.', 'Vuelva a cargar la página e intente de nuevo.'],
};

const PASOS: Record<Exclude<FallaUbicacion, 'permiso'>, string[]> = {
  senal: ['Encienda la ubicación y el wifi del teléfono.', 'Acérquese a una puerta o ventana.', 'Intente de nuevo.'],
  navegador: ['Abra EVI en Chrome o Safari, no dentro de otra aplicación.'],
};

export function AyudaUbicacion({ falla }: { falla: FallaUbicacion }) {
  const pasos = falla === 'permiso' ? PERMITIR[equipo()] : PASOS[falla];
  return (
    <div role="alert" className="rounded-tile bg-gold-soft px-3.5 py-3 text-sm">
      <p className="font-medium text-gold-ink">{TITULO[falla]}</p>
      <ol className="mt-1.5 flex list-decimal flex-col gap-1 pl-5 text-dark">{pasos.map((p) => <li key={p}>{p}</li>)}</ol>
    </div>
  );
}
