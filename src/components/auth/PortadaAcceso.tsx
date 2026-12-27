/**
 * PortadaAcceso.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El lado izquierdo del acceso en PC: logo, titular grande y
 *            la mascota apoyada en el borde de abajo.
 *
 * POR QUÉ EXISTE: Es la primera impresión de un cliente. En celular y
 *            tablet no aparece: ahí la mascota se asoma sobre la hoja.
 *
 * DEPENDE DE: components/mascota/Gatita.tsx, components/ui/Logo.tsx, lib/routes.ts
 * USADO EN:   app/(auth)/layout.tsx
 * ---------------------------------------------------------------
 */
import Link from 'next/link';
import { Gatita } from '@/components/mascota/Gatita';
import { LogoEvi } from '@/components/ui/Logo';
import { RUTA_LANDING } from '@/lib/routes';

export function PortadaAcceso() {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden pl-10 pt-10 text-white lg:flex xl:pl-16 xl:pt-14">
      <Link href={RUTA_LANDING} aria-label="EVI, volver a la página de inicio" className="self-start"><LogoEvi variante="blanco" className="w-20" /></Link>
      <div className="flex flex-col gap-4 py-8 pr-8 motion-safe:animate-asoma">
        <p className="text-6xl font-semibold leading-[0.95] tracking-tighter xl:text-7xl 2xl:text-8xl">Su negocio,<br />bajo control<span className="text-mint">.</span></p>
        <p className="max-w-md text-lg text-white/85">Ventas, compras e inventario en un solo lugar.</p>
      </div>
      {/* Los márgenes negativos recortan el aire del PNG: queda apoyada en el borde. */}
      <Gatita pose="atenta" prioridad className="-mb-[9%] -mt-[8%] h-auto w-[74%] max-w-xl origin-bottom self-start motion-safe:animate-mascota-calma" />
    </aside>
  );
}
