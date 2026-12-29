/**
 * NavInferiorErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Barra flotante: una píldora clara con los accesos diarios,
 *            donde el elegido se abre con su nombre, y aparte el botón
 *            redondo «+» que extiende el menú completo. Se puede esconder.
 *
 * POR QUÉ EXISTE: Referencias 14 y 15 del dueño (27-dic-2026). La barra
 *            negra tapaba la pantalla y solo tenía íconos. En PC aparece
 *            cuando se esconde la barra lateral.
 *
 * DEPENDE DE: components/erp/HojaMasErp.tsx, components/erp/navegacionErp.ts,
 *             hooks/useBarraCompacta.ts, hooks/useBajando.ts
 * USADO EN:   components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useBajando } from '@/hooks/useBajando';
import { useBarraCompacta, useBarraFlotante } from '@/hooks/useBarraCompacta';
import { cn } from '@/lib/cn';
import { RUTA_COMPRA_DIRECTA, RUTA_NUEVA_FACTURA, RUTA_PEDIDO_NUEVO, RUTA_RECIBIR } from '@/lib/routes';
import { hrefActivo } from './gruposNavErp';
import { HojaMasErp } from './HojaMasErp';
import { MODULOS, PANEL, type ModuloErp } from './navegacionErp';

const EN_BARRA = [PANEL, ...MODULOS.filter((m) => m.enBarraInferior)].slice(0, 4);
const CON_PIE_PROPIO = new Set([RUTA_COMPRA_DIRECTA, RUTA_RECIBIR, RUTA_PEDIDO_NUEVO, RUTA_NUEVA_FACTURA]);
const FOCO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

function Acceso({ m, activo }: { m: ModuloErp; activo: boolean }) {
  return (
    <Link href={m.href} aria-label={m.label} title={m.label} aria-current={activo ? 'page' : undefined}
      className={cn('flex h-11 flex-none items-center justify-center rounded-full text-dark motion-safe:transition-all motion-safe:duration-200 motion-safe:active:scale-95', FOCO,
        activo ? 'gap-2 bg-primary-soft px-4 text-primary dark:text-dark' : 'w-11 hover:bg-track')}>
      <m.Icon size={20} strokeWidth={activo ? 2.2 : 1.75} aria-hidden />
      {activo && <span className="text-sm font-semibold [@media(max-width:359px)]:sr-only">{m.label}</span>}
    </Link>
  );
}

// Escondida deja solo una pestaña chica en el borde, para volver a abrirla.
function Pestana({ onMostrar }: { onMostrar: () => void }) {
  return (
    <button type="button" onClick={onMostrar} aria-label="Mostrar la barra" title="Mostrar la barra"
      className={cn('pointer-events-auto grid h-7 w-20 place-items-center rounded-t-tile bg-surface text-muted shadow-float ring-1 ring-line hover:text-dark', FOCO)}>
      <ChevronUp size={18} aria-hidden />
    </button>
  );
}

function Pildora({ pathname, enTarea, masAbierto, onMas, onEsconder }: { pathname: string; enTarea: boolean; masAbierto: boolean; onMas: () => void; onEsconder: () => void }) {
  const puede = useAccesoErp();
  return (
    <div className="pointer-events-auto flex items-center gap-2">
      <div className="flex items-center gap-0.5 rounded-full bg-surface/95 p-1.5 shadow-float ring-1 ring-line backdrop-blur">
        {EN_BARRA.filter((m) => puede(m.href)).map((m) => (
          <Acceso key={m.href} m={m} activo={pathname === m.href || pathname.startsWith(`${m.href}/`)} />
        ))}
        {/* En teléfono solo cabe en Vender y los asistentes; en las demás pantallas se esconde desde «+». */}
        <button type="button" onClick={onEsconder} aria-label="Esconder la barra" title="Esconder la barra"
          className={cn('h-11 w-8 flex-none place-items-center rounded-full text-muted hover:bg-track hover:text-dark', enTarea ? 'grid' : 'hidden sm:grid', FOCO)}>
          <ChevronDown size={17} aria-hidden />
        </button>
      </div>
      <button type="button" onClick={onMas} aria-label="Más módulos" title="Más" aria-haspopup="dialog" aria-expanded={masAbierto}
        className={cn('grid size-14 flex-none place-items-center rounded-full bg-primary text-white shadow-float motion-safe:transition-transform motion-safe:active:scale-95 hover:bg-primary-dark', FOCO, 'focus-visible:ring-offset-2')}>
        <Plus size={24} aria-hidden className={cn('motion-safe:transition-transform motion-safe:duration-200', masAbierto && 'rotate-45')} />
      </button>
    </div>
  );
}

export function NavInferiorErp({ onSalir }: { onSalir: () => void }) {
  const pathname = usePathname();
  const [masAbierto, setMasAbierto] = useState(false);
  const { oculta } = useBarraCompacta();
  const { visible, enTarea, poner } = useBarraFlotante(pathname);
  const bajando = useBajando(pathname);
  if (CON_PIE_PROPIO.has(pathname)) return null;
  return (
    <nav aria-label="Módulos" className={cn('pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 motion-safe:transition-transform motion-safe:duration-200 print:hidden',
      visible ? 'bottom-3' : 'bottom-0', !oculta && 'lg:hidden', visible && bajando && !masAbierto && 'translate-y-24')}>
      {visible
        ? <Pildora pathname={pathname} enTarea={enTarea} masAbierto={masAbierto} onMas={() => setMasAbierto(true)} onEsconder={() => poner(false)} />
        : <Pestana onMostrar={() => poner(true)} />}
      {masAbierto && <HojaMasErp activo={hrefActivo(pathname)} onCerrar={() => setMasAbierto(false)} onSalir={onSalir}
        onEsconder={visible ? () => poner(false) : undefined} />}
    </nav>
  );
}
