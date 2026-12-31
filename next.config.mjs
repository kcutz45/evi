// Encabezados de seguridad: nadie mete la app en otra página (clics engañosos),
// siempre por HTTPS, y solo la propia app puede usar la cámara (escáner) y la ubicación (entrada y salida).
const ENCABEZADOS = [
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(self)' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Marca de cada publicación: lib/memoria.ts descarta lo guardado por una versión anterior.
  env: { NEXT_PUBLIC_VERSION: String(Date.now()) },
  poweredByHeader: false,
  // No se usan imágenes optimizadas: se apaga ese servicio, que tiene fallas conocidas en Next 14.
  images: { unoptimized: true },
  headers: async () => [{ source: '/:path*', headers: ENCABEZADOS }],
};

export default nextConfig;
