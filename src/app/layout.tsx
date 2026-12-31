/**
 * layout.tsx (raíz)
 * ---------------------------------------------------------------
 * PROPÓSITO: Marco HTML de toda la app: idioma, tipografía y estilos.
 *
 * POR QUÉ EXISTE: Inter (sans neo-grotesca estilo Vercel/Apple) y JetBrains
 *            Mono (códigos, SKU y atajos) viven en styles/fuentes: antes se
 *            pedían a Google en cada build y un fallo suyo impedía publicar
 *            (26-dic-2026). Son variables: un archivo cubre todos los pesos.
 *
 * TEMA:      SCRIPT_TEMA pone la clase .dark antes de pintar (si el
 *            usuario eligió oscuro o es su horario) y VigilanteTema la
 *            mantiene al día. suppressHydrationWarning: esa clase la pone
 *            el script, no React, y no debe tomarse como error.
 * BARRA:     SCRIPT_BARRA marca igual si la barra lateral va escondida o
 *            compacta, para que no aparezca ancha al recargar.
 * ---------------------------------------------------------------
 */
import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { VigilanteTema } from '@/components/layout/VigilanteTema';
import { SCRIPT_BARRA } from '@/lib/barraInicial';
import { SCRIPT_TEMA } from '@/lib/tema';
import { marca } from '@/styles/tokens';
import '@/styles/globals.css';

const sans = localFont({
  src: '../styles/fuentes/Inter-latin.woff2',
  weight: '400 700',
  display: 'swap',
  variable: '--font-sans',
});

const mono = localFont({
  src: '../styles/fuentes/JetBrainsMono-latin.woff2',
  weight: '400 600',
  display: 'swap',
  variable: '--font-mono',
  // El ajuste automático imita a Arial, que no es de ancho fijo.
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: 'EVI — Gestión comercial y punto de venta',
  description: 'Controle catálogo, inventario, compras, caja y ventas en quetzales.',
};

export const viewport: Viewport = {
  themeColor: marca.carbon,
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-GT" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_BARRA }} />
      </head>
      <body className="font-sans">
        <VigilanteTema />
        {children}
      </body>
    </html>
  );
}
