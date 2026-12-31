/**
 * VolverConfiguracion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Volver a Configuración desde una pantalla administrativa.
 *
 * POR QUÉ EXISTE: Pedido del dueño (31-dic-2026): Gastos y Sueldos salieron de la
 *            barra y se abren desde el engranaje.
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   gastos/PantallaGastos.tsx, sueldos/PantallaSueldos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { RUTA_CONFIGURACION } from '@/lib/routes';

export function VolverConfiguracion() {
  return (
    <Link href={RUTA_CONFIGURACION} className="-my-2 inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-dark lg:my-0 lg:min-h-0">
      <ArrowLeft size={15} aria-hidden /> Configuración
    </Link>
  );
}
