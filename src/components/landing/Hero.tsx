/**
 * Hero.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Primera pantalla de la portada: titular editorial, botones
 *            de acceso y tarjetas flotantes de productos.
 *
 * POR QUÉ EXISTE: Comunica en un vistazo qué es EVI (ventas, compras,
 *            inventario y caja) siguiendo la composición luminosa de la
 *            referencia «POUR / PLAY» del dueño, sin traslapes en teléfono.
 *
 * DEPENDE DE: components/landing/Recurso.tsx, lib/cn.ts, lib/routes.ts
 * USADO EN:   app/page.tsx
 * ---------------------------------------------------------------
 */

import Link from 'next/link';
import { cn } from '@/lib/cn';
import { RUTA_LOGIN, RUTA_REGISTRO } from '@/lib/routes';
import { Recurso, type NombreRecurso } from './Recurso';

interface Tarjeta {
  etiqueta: string;
  producto: NombreRecurso;
  nombre: string;
  precio: string;
  dato: string;
  lugar: string;
  animacion: string;
  aviso?: boolean;
}

const TARJETAS: Tarjeta[] = [
  {
    etiqueta: 'Existencias',
    producto: 'jarabe',
    nombre: 'Jarabe 120 ml',
    precio: 'Q45.00',
    dato: '36 u disponibles',
    lugar: 'hidden sm:block sm:left-[6%] sm:bottom-[11%] -rotate-6 lg:left-[3%] lg:bottom-[33%]',
    animacion: 'motion-safe:animate-flota',
  },
  {
    etiqueta: 'Alerta',
    producto: 'cafe',
    nombre: 'Café molido',
    precio: 'Q38.50',
    dato: 'Por agotarse: 4 u',
    lugar: 'hidden lg:block lg:left-[13.5%] lg:bottom-[11%] rotate-3',
    animacion: 'motion-safe:animate-flota-inversa',
    aviso: true,
  },
  {
    etiqueta: 'Lotes',
    producto: 'tabletas',
    nombre: 'Tabletas 500 mg',
    precio: 'Q64.50',
    dato: '12 cajas en bodega',
    lugar: 'hidden lg:block lg:right-[13.5%] lg:bottom-[11%] -rotate-3',
    animacion: 'motion-safe:animate-flota-lenta',
  },
  {
    etiqueta: 'Ventas',
    producto: 'bebida',
    nombre: 'Bebida natural',
    precio: 'Q8.00',
    dato: '84 u vendidas hoy',
    lugar: 'hidden sm:block sm:right-[6%] sm:bottom-[11%] rotate-6 lg:right-[3%] lg:bottom-[33%]',
    animacion: 'motion-safe:animate-flota-inversa',
  },
];

const FICHAS_MOVIL: { producto: NombreRecurso; nombre: string; detalle: string; aviso: boolean }[] = [
  { producto: 'jarabe', nombre: 'Jarabe 120 ml', detalle: '36 u · Q45.00', aviso: false },
  { producto: 'cafe', nombre: 'Café molido', detalle: '4 u · Q38.50', aviso: true },
  { producto: 'tabletas', nombre: 'Tabletas', detalle: '12 cajas · Q64.50', aviso: false },
  { producto: 'bebida', nombre: 'Bebida natural', detalle: '84 u · Q8.00', aviso: false },
];

export function Hero() {
  return (
    <section id="inicio" className="relative h-dvh min-h-[680px] overflow-hidden bg-portada-clara text-noche">
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-5 pb-[8vh] pt-20 text-center">
        <span className="inline-flex items-center rounded-full bg-white/85 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-dark ring-1 ring-primary/15">
          ERP y punto de venta · Guatemala
        </span>
        <h1 className="mt-4 text-[13vw] font-bold leading-[0.88] tracking-tighter sm:text-[9.5vw] lg:text-[7.6vw]">
          Su negocio,<br />bajo control<span className="text-cielo">.</span>
        </h1>
        <p className="mt-4 max-w-md text-balance text-base text-noche/80 sm:max-w-xl sm:text-lg lg:text-xl">
          Ventas, compras, inventario y caja en un solo lugar.
        </p>
        <AccionesHero />
        <FranjaMovil />
      </div>
      {TARJETAS.map((t) => <TarjetaProducto key={t.producto} {...t} />)}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[8%] bg-primary" />
    </section>
  );
}

function AccionesHero() {
  return (
    <div className="mt-6 flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <Link
          href={RUTA_REGISTRO}
          className="inline-flex h-12 items-center rounded-full bg-primary px-6 text-base font-semibold text-white transition hover:bg-primary-dark"
        >
          Registrar mi empresa
        </Link>
        <Link
          href={RUTA_LOGIN}
          className="inline-flex h-12 items-center rounded-full bg-white px-6 text-base font-semibold text-primary-dark ring-1 ring-noche/10 transition hover:bg-cielo-claro"
        >
          Iniciar sesión
        </Link>
      </div>
      <a
        href="#recorrido"
        className="text-sm font-medium text-primary-dark underline decoration-cielo/60 underline-offset-4 transition hover:text-noche"
      >
        Ver cómo funciona
      </a>
    </div>
  );
}

function FranjaMovil() {
  return (
    <div aria-hidden className="mt-5 grid w-full max-w-xs grid-cols-2 gap-2 sm:hidden">
      {FICHAS_MOVIL.map((f) => (
        <div key={f.nombre} className="flex items-center gap-2 rounded-card bg-white/95 p-2 text-left shadow-card ring-1 ring-noche/5">
          <Recurso nombre={f.producto} className="size-9 flex-none" />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-noche">{f.nombre}</p>
            <p className={cn('tabular text-[11px] font-medium', f.aviso ? 'text-gata-pelo-sombra' : 'text-primary-dark')}>{f.detalle}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function TarjetaProducto({ etiqueta, producto, nombre, precio, dato, lugar, animacion, aviso }: Tarjeta) {
  return (
    <div aria-hidden className={cn('w-40 lg:w-[min(12.5vw,196px)]', 'absolute', lugar)}>
      <div
        className={cn(
          'rounded-sheet bg-white p-2.5 text-left shadow-float ring-1 ring-noche/5 transition duration-300 hover:scale-[1.03] lg:p-3',
          animacion,
        )}
      >
        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-dark/80">{etiqueta}</p>
        <div className="flex h-24 items-center justify-center rounded-card bg-cielo-palido p-2 lg:h-[min(10.5vw,160px)]">
          <Recurso nombre={producto} className="h-full w-auto" />
        </div>
        <p className="mt-2 truncate text-xs font-medium text-noche lg:text-sm">{nombre}</p>
        <p className="tabular text-base font-bold text-noche lg:text-xl">{precio}</p>
        <span
          className={cn(
            'mt-1 inline-flex max-w-full truncate rounded-full px-2 py-0.5 text-[11px] font-medium',
            aviso ? 'bg-gold-soft text-gold-ink' : 'bg-cielo-palido text-primary-dark',
          )}
        >
          {dato}
        </span>
      </div>
    </div>
  );
}
