/**
 * LoImportante.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lista corta del Dashboard: qué es a la izquierda y
 *            cuánto a la derecha. Cada renglón lleva a su pantalla.
 *
 * POR QUÉ EXISTE: Reemplaza el cuadro de cuatro cifras (dueño, 28-dic-2026).
 *
 * DEPENDE DE: lib/loImportante.ts, hooks/useMontosOcultos.ts
 * USADO EN:   ./widgets/PintarWidget.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Boxes, CircleAlert, Clock, HandCoins, PackageCheck, Receipt, Truck, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useMonto } from '@/hooks/useMontosOcultos';
import { cn } from '@/lib/cn';
import { loImportante, type ClaveImportante, type RenglonImportante } from '@/lib/loImportante';
import type { PanelHoy } from '@/lib/panelHoy';
import { RUTA_COMPRAS } from '@/lib/routes';
import type { TamanoWidget } from '@/lib/widgetsPanel';
import { enCascada } from '../movimiento';
import { TarjetaChica } from './widgets/TarjetaChica';

const ICONO: Record<ClaveImportante, LucideIcon> = {
  pagar: Receipt, cobrar: HandCoins, recibido: PackageCheck, atrasados: Clock, llegan: Truck, bajos: Boxes,
};

function Renglon({ r, orden, monto }: { r: RenglonImportante; orden: number; monto: (n: number) => string }) {
  const Icono = ICONO[r.clave];
  return (
    <li className={enCascada(orden)}>
      <Link href={r.href} className="flex min-h-14 items-center gap-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
        <Icono size={20} strokeWidth={1.75} className={cn('flex-none', r.atender ? 'text-gold' : 'text-primary')} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold leading-snug text-dark">{r.titulo}</span>
          <span className={cn('tabular block truncate text-xs leading-snug', r.atender ? 'font-medium text-gold-ink' : 'text-muted')}>{r.detalle}</span>
        </span>
        <span className="tabular flex-none text-base font-semibold tracking-tight text-dark">{r.monto !== undefined ? monto(r.monto) : r.cantidad}</span>
      </Link>
    </li>
  );
}

export function LoImportante({ data, sin, tamano }: { data: PanelHoy; sin: ClaveImportante[]; tamano: TamanoWidget }) {
  const monto = useMonto();
  const lista = loImportante(data, monto).filter((r) => !sin.includes(r.clave));
  if (tamano === 'chico') {
    const [primero] = [...lista].sort((a, b) => Number(b.atender) - Number(a.atender));
    return <TarjetaChica titulo="Lo importante" valor={String(lista.length)} detalle={primero?.titulo ?? 'Nada que atender'} atender={primero?.atender} Icon={CircleAlert} href={primero?.href ?? RUTA_COMPRAS} />;
  }
  return (
    <section aria-label="Lo importante" className="h-full rounded-sheet bg-surface px-3.5 pb-1 pt-3.5 ring-1 ring-line md:px-5 md:pt-5">
      <h2 className="text-base font-semibold tracking-tight text-dark md:text-lg">Lo importante</h2>
      {lista.length === 0 && <p className="py-3 text-sm text-muted">Nada que atender por ahora.</p>}
      <ul className="divide-y divide-line">{lista.map((r, i) => <Renglon key={r.clave} r={r} orden={i} monto={monto} />)}</ul>
    </section>
  );
}
