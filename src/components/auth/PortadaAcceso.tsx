/**
 * PortadaAcceso.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El lado izquierdo del acceso en PC: logo y titular grande.
 *
 * POR QUÉ EXISTE: Es la primera impresión de un cliente. En celular y
 *            tablet no aparece: ahí solo va el logo sobre la hoja.
 *
 * DEPENDE DE: components/ui/Logo.tsx, lib/routes.ts
 * USADO EN:   app/(auth)/layout.tsx
 * ---------------------------------------------------------------
 */
import Link from 'next/link';
import { LogoEvi } from '@/components/ui/Logo';
import { RUTA_LANDING } from '@/lib/routes';

export function PortadaAcceso() {
  return (
    <aside className="relative hidden flex-col overflow-hidden pl-10 pt-10 text-white lg:flex xl:pl-16 xl:pt-14">
      <Link href={RUTA_LANDING} aria-label="EVI, volver a la página de inicio" className="self-start"><LogoEvi variante="blanco" className="w-20" /></Link>
      <div className="flex flex-1 flex-col justify-center gap-4 pb-24 pr-8 motion-safe:animate-asoma">
        <p className="text-6xl font-semibold leading-[0.95] tracking-tighter xl:text-7xl 2xl:text-8xl">Su negocio,<br />bajo control<span className="text-mint">.</span></p>
        <p className="max-w-md text-lg text-white/85">Ventas, compras e inventario en un solo lugar.</p>
      </div>
    </aside>
  );
}
