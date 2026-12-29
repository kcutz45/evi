/**
 * PanelProceso.tsx
 *
 * PROPÓSITO:  Panel que entra desde la derecha al guardar: la mercadería viajando del
 *             proveedor a la bodega mientras se procesa y, al terminar, el resumen.
 * POR QUÉ EXISTE: Referencia en video del dueño (26-dic-2026): que se note que se está
 *             procesando y que quede claro qué se guardó y cuál es el paso siguiente.
 * DEPENDE DE: hooks/useProcesoCompra.ts, components/ui/Hoja.tsx
 * USADO EN:   compras/comprar/FlujoComprar.tsx, app/(erp)/compras/recibir/page.tsx
 */
'use client';

import { Check, Package, Store, Truck, Warehouse } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Hoja } from '@/components/ui/Hoja';
import type { ProcesoCompra, ResumenProceso } from '@/hooks/useProcesoCompra';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { APARECE_CHECK, enCascada } from '../../movimiento';

const TEXTOS: Record<ResumenProceso['tipo'], { guardando: string; listo: string }> = {
  compra: { guardando: 'Guardando la compra…', listo: 'Compra guardada' },
  ruta: { guardando: 'Guardando la compra…', listo: 'Compra guardada' },
  pedido: { guardando: 'Guardando el pedido…', listo: 'Pedido guardado' },
  recepcion: { guardando: 'Guardando la recepción…', listo: 'Mercadería recibida' },
};
const RENGLONES_ESPERA = [0, 1, 2, 3];
const EXTREMO = 'grid size-12 flex-none place-items-center rounded-full bg-primary-soft text-primary dark:text-dark';

function Guardando({ tipo }: { tipo: ResumenProceso['tipo'] }) {
  const Llega = tipo === 'pedido' || tipo === 'ruta' ? Truck : Warehouse;
  return (
    <div role="status" className="flex flex-col gap-8 py-8">
      <div className="flex items-center gap-3">
        <span className={EXTREMO}><Store size={22} aria-hidden /></span>
        <span className="relative h-8 flex-1">
          <span aria-hidden className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-primary/30" />
          <span className="absolute top-0 grid size-8 place-items-center rounded-tile bg-primary text-white motion-safe:animate-travel"><Package size={17} aria-hidden /></span>
        </span>
        <span className={EXTREMO}><Llega size={22} aria-hidden /></span>
      </div>
      <p className="text-center text-sm text-muted">Espere un momento.</p>
      <div aria-hidden className="flex flex-col gap-4 motion-safe:animate-pulse">
        {RENGLONES_ESPERA.map((i) => (
          <span key={i} className="flex justify-between"><span className="h-3 w-24 rounded-full bg-track" /><span className="h-3 w-16 rounded-full bg-track" /></span>
        ))}
      </div>
    </div>
  );
}

function Listo({ proceso }: { proceso: ProcesoCompra }) {
  const { resumen: r, acciones } = proceso;
  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col items-center gap-1 pt-4 text-center">
        <span className={cn('mb-2 grid size-16 place-items-center rounded-full bg-mint text-mint-ink', APARECE_CHECK)}><Check size={32} strokeWidth={2.5} aria-hidden /></span>
        {r.total !== null && <p className="tabular text-3xl font-semibold tracking-tight text-dark">{formatCurrency(r.total)}</p>}
        <p className="break-words text-sm text-muted">{r.proveedor}</p>
      </div>
      <dl className="flex flex-col divide-y divide-line rounded-card px-4 ring-1 ring-line">
        {r.renglones.map(([etiqueta, valor], i) => (
          <div key={etiqueta} className={cn('flex items-baseline justify-between gap-4 py-3 text-sm', enCascada(i))}>
            <dt className="flex-none text-muted">{etiqueta}</dt><dd className="min-w-0 break-words text-right font-semibold text-dark">{valor}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto flex flex-col gap-2">
        {acciones.map((a, i) => (
          <Link key={a.href} href={a.href}
            className={cn('inline-flex min-h-12 items-center justify-center rounded-tile px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
              i === 0 ? 'bg-primary text-white hover:opacity-90' : 'bg-surface text-dark ring-1 ring-line hover:ring-dark')}>
            {a.texto}
          </Link>
        ))}
      </div>
    </div>
  );
}

export function PanelProceso({ proceso }: { proceso: ProcesoCompra | null }) {
  const router = useRouter();
  if (!proceso) return null;
  const listo = proceso.fase === 'listo';
  const textos = TEXTOS[proceso.resumen.tipo];
  // Mientras guarda no se puede cerrar; ya guardado, cerrar lleva al paso siguiente.
  const cerrar = () => { const destino = proceso.acciones[0]; if (listo && destino) router.push(destino.href); };
  return (
    <Hoja lateral titulo={listo ? textos.listo : textos.guardando} onCerrar={cerrar}>
      {listo ? <Listo proceso={proceso} /> : <Guardando tipo={proceso.resumen.tipo} />}
    </Hoja>
  );
}
