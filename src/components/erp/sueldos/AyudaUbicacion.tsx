/**
 * AyudaUbicacion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Decir qué hacer cuando el teléfono no da la ubicación.
 *
 * POR QUÉ EXISTE: Si una vez se negó el permiso, el navegador ya no vuelve a
 *            preguntar: hay que permitirlo en sus ajustes (dueño, 30-dic-2026).
 *
 * DEPENDE DE: lib/ubicacion.ts
 * USADO EN:   ./HojaUbicacion.tsx
 * ---------------------------------------------------------------
 */
import type { FallaUbicacion } from '@/lib/ubicacion';

const TITULO: Record<FallaUbicacion, string> = {
  permiso: 'Este teléfono no tiene permitida la ubicación para EVI.',
  senal: 'El teléfono no encontró su ubicación.',
  navegador: 'Este navegador no da la ubicación.',
};

const PASOS: Record<FallaUbicacion, string[]> = {
  permiso: [
    'Encienda la ubicación del teléfono.',
    'Android: toque el ícono junto a la dirección de la página, luego «Permisos» y permita «Ubicación».',
    'iPhone: Ajustes, Privacidad y seguridad, Localización, Safari: elija «Al usar la app» y active «Ubicación exacta».',
    'Vuelva a cargar la página e intente de nuevo.',
  ],
  senal: ['Encienda la ubicación y el wifi del teléfono.', 'Acérquese a una puerta o ventana.', 'Intente de nuevo.'],
  navegador: ['Abra EVI en Chrome o Safari, no dentro de otra aplicación.'],
};

export function AyudaUbicacion({ falla }: { falla: FallaUbicacion }) {
  return (
    <div role="alert" className="rounded-tile bg-gold-soft px-3.5 py-3 text-sm">
      <p className="font-medium text-gold-ink">{TITULO[falla]}</p>
      <ol className="mt-1.5 flex list-decimal flex-col gap-1 pl-5 text-dark">{PASOS[falla].map((p) => <li key={p}>{p}</li>)}</ol>
    </div>
  );
}
