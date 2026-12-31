/**
 * BotonConfiguracion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El engranaje que abre la configuración del negocio elegido.
 *
 * POR QUÉ EXISTE: Va junto al nombre del negocio, en el teléfono y en la
 *            computadora: así se ve cuál se está configurando.
 *
 * DEPENDE DE: hooks/useAccesoErp.ts
 * USADO EN:   components/erp/MarcoErp.tsx, components/erp/BarraErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Settings } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { cn } from '@/lib/cn';
import { RUTA_CONFIGURACION } from '@/lib/routes';

export function BotonConfiguracion() {
  const puede = useAccesoErp();
  const aqui = usePathname() === RUTA_CONFIGURACION;
  if (!puede(RUTA_CONFIGURACION)) return null;
  return (
    <Link href={RUTA_CONFIGURACION} aria-label="Configuración del negocio" title="Configuración del negocio" aria-current={aqui ? 'page' : undefined}
      className={cn('grid size-11 flex-none place-items-center rounded-tile ring-1 ring-line transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        aqui ? 'bg-primary-soft text-primary dark:text-dark' : 'bg-surface text-muted hover:text-dark')}>
      <Settings size={17} aria-hidden />
    </Link>
  );
}
