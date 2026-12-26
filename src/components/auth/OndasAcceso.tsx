/**
 * OndasAcceso.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las líneas finas que ondulan despacio sobre el degradado
 *            del acceso.
 *
 * POR QUÉ EXISTE: Textura de la referencia del dueño, hecha en SVG:
 *            nítida en cualquier pantalla y sin descargar imágenes.
 *
 * DEPENDE DE: tailwind.config.ts (animate-ondas)
 * USADO EN:   app/(auth)/layout.tsx
 * ---------------------------------------------------------------
 */
const LINEAS = 34;
const SEPARACION = 13;

const CURVAS = Array.from({ length: LINEAS }, (_, i) => {
  const y = i * SEPARACION - 40;
  return `M-120 ${y} C 160 ${y + 150} 420 ${y + 170} 640 ${y + 60} S 1040 ${y - 60} 1320 ${y + 90}`;
}).join(' ');

export function OndasAcceso() {
  return (
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMin slice" aria-hidden className="pointer-events-none absolute inset-0 size-full">
      <path d={CURVAS} fill="none" strokeWidth="1.4" className="stroke-white/20 motion-safe:animate-ondas" />
    </svg>
  );
}
