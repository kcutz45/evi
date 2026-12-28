/**
 * WidgetVentasHoy.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El dato principal del Dashboard: lo vendido hoy, en grande. En
 *            tamaño grande suma los accesos a lo que más se hace.
 *
 * POR QUÉ EXISTE: Referencia 18 del dueño (28-dic-2026, «más o menos así
 *            quisiera ver»). En los accesos no se repiten Vender, Caja ni
 *            Productos: ya están en la barra de abajo.
 *
 * DEPENDE DE: hooks/useMontosOcultos.ts, hooks/useAccesoErp.ts, lib/panelHoy.ts
 * USADO EN:   ./PintarWidget.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronRight, Eye, EyeOff, HandCoins, PackageCheck, Receipt, ShoppingCart, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useMonto, useMontosOcultos } from '@/hooks/useMontosOcultos';
import { cn } from '@/lib/cn';
import { variacion, type VentasHoy } from '@/lib/panelHoy';
import { RUTA_CLIENTES, RUTA_COMPRA_DIRECTA, RUTA_POR_PAGAR, RUTA_RECIBIR, RUTA_VENTAS } from '@/lib/routes';
import type { TamanoWidget } from '@/lib/widgetsPanel';
import { TarjetaChica } from './TarjetaChica';

const FOCO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';
const ACCESOS = [
  { href: RUTA_COMPRA_DIRECTA, texto: 'Comprar', Icon: ShoppingCart },
  { href: RUTA_RECIBIR, texto: 'Recibir', Icon: PackageCheck },
  { href: RUTA_CLIENTES, texto: 'Cobrar', Icon: HandCoins },
  { href: RUTA_POR_PAGAR, texto: 'Pagar', Icon: Receipt },
];

const cuantas = (n: number) => (n === 0 ? 'Todavía sin ventas' : `${n} ${n === 1 ? 'venta' : 'ventas'}`);

function Monto({ ventas }: { ventas: VentasHoy }) {
  const { ocultos, alternar } = useMontosOcultos();
  const monto = useMonto();
  const cambio = variacion(ventas.hoy, ventas.ayer_a_esta_hora);
  const Ojo = ocultos ? EyeOff : Eye;
  return (
    <div className="flex flex-col items-center text-center">
      <button type="button" onClick={alternar} aria-pressed={ocultos} aria-label={ocultos ? 'Ventas de hoy. Mostrar los montos' : 'Ventas de hoy. Ocultar los montos'}
        className={cn('inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm text-white/80', FOCO)}>
        Ventas de hoy <Ojo size={16} aria-hidden />
      </button>
      <p className="tabular -mt-1 whitespace-nowrap text-[2.75rem] font-semibold leading-none tracking-tighter">{monto(ventas.hoy)}</p>
      <Link href={RUTA_VENTAS} className={cn('inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm text-white/80', FOCO)}>
        <span>{cuantas(ventas.ventas_hoy)}{cambio && <> · <span className={cn('font-semibold', cambio.sube ? 'text-cielo-claro' : 'text-white')}>{cambio.texto}</span> que ayer a esta hora</>}</span>
        <ChevronRight size={15} className="flex-none" aria-hidden />
      </Link>
    </div>
  );
}

function Accesos({ conCobros }: { conCobros: boolean }) {
  const puede = useAccesoErp();
  const lista = ACCESOS.filter((a) => puede(a.href) && (a.href !== RUTA_CLIENTES || conCobros));
  if (lista.length === 0) return null;
  return (
    <nav aria-label="Accesos rápidos" className="grid auto-cols-fr grid-flow-col gap-2 md:mx-auto md:auto-cols-[7rem]">
      {lista.map(({ href, texto, Icon }, i) => (
        <Link key={href} href={href} className={cn('group flex flex-col items-center gap-1.5 rounded-tile text-xs font-medium', FOCO)}>
          <span className={cn('grid h-12 w-full place-items-center rounded-full motion-safe:transition-transform motion-safe:group-active:scale-95', i === 0 ? 'bg-primary' : 'bg-white/10')}>
            <Icon size={20} strokeWidth={1.75} aria-hidden />
          </span>
          {texto}
        </Link>
      ))}
    </nav>
  );
}

export function WidgetVentasHoy({ ventas, conCobros, tamano }: { ventas: VentasHoy; conCobros: boolean; tamano: TamanoWidget }) {
  const monto = useMonto();
  if (tamano === 'chico') {
    const cambio = variacion(ventas.hoy, ventas.ayer_a_esta_hora);
    return <TarjetaChica titulo="Ventas de hoy" valor={monto(ventas.hoy)} Icon={TrendingUp} href={RUTA_VENTAS}
      detalle={cambio ? `${cuantas(ventas.ventas_hoy)} · ${cambio.texto} que ayer` : cuantas(ventas.ventas_hoy)} />;
  }
  return (
    <section aria-label="Ventas de hoy" className="flex h-full flex-col justify-center gap-3 rounded-sheet bg-primary-deep px-3.5 pb-4 pt-2 text-white">
      <Monto ventas={ventas} />
      {tamano === 'grande' && <Accesos conCobros={conCobros} />}
    </section>
  );
}
