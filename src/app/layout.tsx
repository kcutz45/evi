/**
 * layout.tsx (raíz)
 * ---------------------------------------------------------------
 * PROPÓSITO: Marco HTML de toda la app: idioma, tipografía y estilos.
 *
 * POR QUÉ EXISTE: next/font descarga Inter (sans neo-grotesca estilo
 *            Vercel/Apple) y JetBrains Mono (códigos, SKU y atajos) en
 *            el build y las sirve localmente: sin parpadeo ni llamadas
 *            externas en cada visita.
 *
 * TEMA:      SCRIPT_TEMA pone la clase .dark antes de pintar (si el
 *            usuario eligió oscuro o es su horario) y VigilanteTema la
 *            mantiene al día. suppressHydrationWarning: esa clase la pone
 *            el script, no React, y no debe tomarse como error.
 * ---------------------------------------------------------------
 */
import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { VigilanteTema } from '@/components/layout/VigilanteTema';
import { SCRIPT_TEMA } from '@/lib/tema';
import { marca } from '@/styles/tokens';
import '@/styles/globals.css';

const sans = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-sans',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'EVI — Gestión comercial y punto de venta',
  description: 'Controlá catálogo, inventario, compras, caja y ventas en quetzales.',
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
      </head>
      <body className="font-sans">
        <VigilanteTema />
        {children}
      </body>
    </html>
  );
}
