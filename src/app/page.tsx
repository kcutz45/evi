/**
 * page.tsx (raíz): portada pública
 * ---------------------------------------------------------------
 * PROPÓSITO: Presenta EVI a un cliente nuevo: titular, recorrido animado,
 *            escaparate por rubro, módulos y acceso.
 *
 * POR QUÉ EXISTE: Reemplaza la página de la aplicación anterior (eventos y finanzas
 *            personales), que ya no describía el producto (dueño, 26-dic-2026).
 *            Quien ya tiene sesión no la ve: el middleware lo manda al panel.
 *
 * DEPENDE DE: components/landing/*
 * USADO EN:   ruta /
 * ---------------------------------------------------------------
 */

import type { Metadata } from 'next';
import { Cierre } from '@/components/landing/Cierre';
import { Degradados } from '@/components/landing/escena/Mercaderia';
import { Hero } from '@/components/landing/Hero';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { Modulos } from '@/components/landing/Modulos';
import { Recorrido } from '@/components/landing/Recorrido';
import { RubrosShowcase } from '@/components/landing/RubrosShowcase';

export const metadata: Metadata = {
  title: 'EVI — Su negocio, bajo control',
  description: 'Ventas, compras, inventario, caja y reportes en un solo lugar. Gestión comercial y punto de venta para Guatemala.',
};

export default function LandingPage() {
  return (
    <>
      <Degradados />
      <LandingHeader />
      <main>
        <Hero />
        <Recorrido />
        <RubrosShowcase />
        <Modulos />
        <Cierre />
      </main>
    </>
  );
}
