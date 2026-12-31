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
import type { VinculadorGlobo } from '../GloboBarraErp';
import { esDelEngranaje, hrefActivo } from '../gruposNavErp';

const TEXTO = 'Configuración y administración';

// vincularGlobo: en la barra achicada, el nombre sale en un globo.
export function BotonConfiguracion({ vincularGlobo }: { vincularGlobo?: VinculadorGlobo }) {
  const puede = useAccesoErp();
  const aqui = esDelEngranaje(hrefActivo(usePathname()));
  if (!puede(RUTA_CONFIGURACION)) return null;
  return (
    <Link href={RUTA_CONFIGURACION} aria-label={TEXTO} title={vincularGlobo ? undefined : TEXTO} aria-current={aqui ? 'page' : undefined}
      {...(vincularGlobo ? vincularGlobo({ titulo: 'Configuración', descripcion: 'Negocio, equipo y gastos' }) : {})}
      className={cn('grid size-11 flex-none place-items-center rounded-tile ring-1 ring-line transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        aqui ? 'bg-primary-soft text-primary dark:text-dark' : 'bg-surface text-muted hover:text-dark')}>
      <Settings size={17} aria-hidden />
    </Link>
  );
}
