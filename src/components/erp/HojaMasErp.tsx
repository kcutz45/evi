/**
 * HojaMasErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que se extiende al tocar «+»: todos los módulos en
 *            cuadros con ícono; el que tiene pantallas adentro las abre
 *            debajo, sin salir del menú.
 *
 * POR QUÉ EXISTE: La lista completa era larga y todo iba junto (dueño,
 *            27-dic-2026). Aquí se ve un módulo a la vez.
 *
 * DEPENDE DE: components/ui/MarcoHoja.tsx, components/erp/gruposNavErp.ts,
 *             hooks/useBarraCompacta.ts
 * USADO EN:   components/erp/NavInferiorErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronDown, LogOut, PanelLeftOpen, Settings } from 'lucide-react';
import Link from 'next/link';
import { useId, useState } from 'react';
import { MenuTema } from '@/components/layout/MenuTema';
import { MarcoHoja } from '@/components/ui/MarcoHoja';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useBarraCompacta } from '@/hooks/useBarraCompacta';
import { cn } from '@/lib/cn';
import { RUTA_CONFIGURACION } from '@/lib/routes';
import { esDelEngranaje, grupoDeRuta, gruposDelMenu, type EntradaNav } from './gruposNavErp';

interface HojaMasErpProps {
  activo: string | undefined;
  onCerrar: () => void;
  onSalir: () => void;
  // Esconde la barra flotante para dejar la pantalla libre.
  onEsconder?: () => void;
}

const CUADRO = 'flex min-h-[4.5rem] flex-col items-center justify-center gap-1.5 rounded-card px-1 py-2 text-center text-xs font-medium leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const OPCION = 'min-h-11 items-center justify-center gap-2 rounded-tile text-sm font-medium text-primary ring-1 ring-line hover:bg-track dark:text-dark';
const ELEGIDO = 'bg-primary-soft text-primary dark:text-dark';
const NORMAL = 'bg-light text-dark ring-1 ring-line hover:bg-track';

interface CuadroProps { e: EntradaNav; activo: string | undefined; abierto: boolean; onAbrir: () => void; onCerrar: () => void }

function Cuadro({ e, activo, abierto, onAbrir, onCerrar }: CuadroProps) {
  const dentro = <><e.Icon size={21} strokeWidth={1.75} aria-hidden /> {e.label}</>;
  if (!e.hijos) {
    const esActivo = activo === e.href;
    return <Link href={e.href ?? ''} onClick={onCerrar} aria-current={esActivo ? 'page' : undefined} className={cn(CUADRO, esActivo ? ELEGIDO : NORMAL)}>{dentro}</Link>;
  }
  return <button type="button" onClick={onAbrir} aria-expanded={abierto} className={cn(CUADRO, abierto ? ELEGIDO : NORMAL)}>{dentro}</button>;
}

function Pantallas({ grupo, activo, onCerrar }: { grupo: EntradaNav; activo: string | undefined; onCerrar: () => void }) {
  return (
    <section aria-label={`Pantallas de ${grupo.label}`} className="rounded-card bg-primary-soft p-3 motion-safe:animate-sube">
      <h3 className="mb-2 text-xs font-medium text-muted">{grupo.label}</h3>
      <div className="flex flex-wrap gap-2">
        {grupo.hijos?.map((h) => (
          <Link key={h.href} href={h.href} onClick={onCerrar} aria-current={h.href === activo ? 'page' : undefined}
            className={cn('inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium transition-colors',
              h.href === activo ? 'bg-primary text-white' : 'bg-surface text-dark ring-1 ring-line hover:bg-track')}>
            {h.label}
          </Link>
        ))}
      </div>
    </section>
  );
}

// En teléfono, el tema y salir viven aquí: arriba queda lugar para la campana.
function Cuenta({ onSalir }: { onSalir: () => void }) {
  return (
    <div className="flex flex-col gap-3 sm:hidden">
      <div className="rounded-card ring-1 ring-line [&>*]:border-b-0"><MenuTema /></div>
      <button type="button" onClick={onSalir} className={cn(OPCION, 'flex')}><LogOut size={17} aria-hidden /> Salir</button>
    </div>
  );
}

export function HojaMasErp({ activo, onCerrar, onSalir, onEsconder }: HojaMasErpProps) {
  const idTitulo = useId();
  const { oculta, esconder } = useBarraCompacta();
  const puede = useAccesoErp();
  const entradas = gruposDelMenu(puede);
  const [abierto, setAbierto] = useState(() => (activo ? grupoDeRuta(activo) : undefined));
  const grupo = entradas.find((e) => e.id === abierto && e.hijos);
  return (
    <MarcoHoja onCerrar={onCerrar} tituloId={idTitulo} clasePanel="max-h-[85%]">
      <h2 id={idTitulo} className="text-lg font-semibold tracking-tight text-dark">Menú</h2>
      <div className="mt-3 flex flex-col gap-3">
        {grupo && <Pantallas key={grupo.id} grupo={grupo} activo={activo} onCerrar={onCerrar} />}
        <div className="grid grid-cols-4 gap-2">
          {entradas.map((e) => (
            <Cuadro key={e.id} e={e} activo={activo} abierto={abierto === e.id} onCerrar={onCerrar}
              onAbrir={() => setAbierto((a) => (a === e.id ? undefined : e.id))} />
          ))}
          {/* Con la barra escondida no hay engranaje arriba; en teléfono y tableta sí. */}
          {puede(RUTA_CONFIGURACION) && (
            <Link href={RUTA_CONFIGURACION} onClick={onCerrar} className={cn(CUADRO, 'hidden lg:flex', esDelEngranaje(activo) ? ELEGIDO : NORMAL)}>
              <Settings size={21} strokeWidth={1.75} aria-hidden /> Configuración
            </Link>
          )}
        </div>
        <Cuenta onSalir={() => { onCerrar(); onSalir(); }} />
        {onEsconder && (
          <button type="button" onClick={() => { onEsconder(); onCerrar(); }} className={cn(OPCION, 'flex')}>
            <ChevronDown size={17} aria-hidden /> Esconder la barra de abajo
          </button>
        )}
        {oculta && (
          <button type="button" onClick={() => { esconder(false); onCerrar(); }}
            className={cn(OPCION, 'hidden lg:flex')}>
            <PanelLeftOpen size={17} aria-hidden /> Mostrar la barra lateral
          </button>
        )}
      </div>
    </MarcoHoja>
  );
}
