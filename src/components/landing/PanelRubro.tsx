/**
 * PanelRubro.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tarjeta interactiva con el detalle del rubro activo:
 *            sus productos, resumen, tres métricas de ejemplo, tabla de renglones y
 *            ventaja clave.
 *
 * POR QUÉ EXISTE: Mantiene RubrosShowcase.tsx por debajo del límite de
 *            200 líneas y separa la ficha visual del selector inferior.
 *
 * DEPENDE DE: components/landing/Recurso.tsx, lib/rubrosPortada.ts, lib/cn.ts, lib/routes.ts, lucide-react
 * USADO EN:   components/landing/RubrosShowcase.tsx
 * ---------------------------------------------------------------
 */

import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { RUTA_REGISTRO } from '@/lib/routes';
import type { IdRubro, RubroPortada } from '@/lib/rubrosPortada';
import { Recurso, type NombreRecurso } from './Recurso';

const RECURSOS: Record<IdRubro, NombreRecurso[]> = {
  abarroteria: ['frasco-cafe', 'bebida'],
  farmacia: ['jarabe', 'tabletas'],
  granos: ['saco-granos'],
  calzado: ['calzado'],
};

export function PanelRubro({ rubro }: { rubro: RubroPortada }) {
  return (
    <article
      key={rubro.id}
      id={`panel-rubro-${rubro.id}`}
      role="tabpanel"
      aria-labelledby={`tab-rubro-${rubro.id}`}
      className="relative mx-auto max-w-4xl animate-crece rounded-sheet bg-white/[0.06] p-5 ring-1 ring-white/15 backdrop-blur-md motion-reduce:animate-none sm:p-8 lg:p-10"
    >
      <EncabezadoRubro rubro={rubro} />
      <MetricasRubro metricas={rubro.metricas} />
      <TablaRenglones renglones={rubro.renglones} />
      <p className="mt-5 flex items-center gap-2 text-sm text-white/80">
        <CheckCircle2 className="size-4 shrink-0 text-mint" aria-hidden />
        <span>{rubro.ventaja}</span>
      </p>
    </article>
  );
}

function ProductosRubro({ id }: { id: IdRubro }) {
  const recursos = RECURSOS[id];
  return (
    <div aria-hidden className="flex h-28 flex-none items-center justify-center gap-1 rounded-card bg-cielo-palido px-4 py-2 sm:h-32 sm:w-52">
      {recursos.map((r) => <Recurso key={r} nombre={r} className={cn('h-full w-auto min-w-0', recursos.length > 1 && 'max-w-[50%]')} />)}
    </div>
  );
}

function EncabezadoRubro({ rubro }: { rubro: RubroPortada }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        <ProductosRubro id={rubro.id} />
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-mint">
            {rubro.numero} / {rubro.nombre}
          </p>
          <p className="mt-2 max-w-xl text-base text-white/85 sm:text-lg">{rubro.resumen}</p>
        </div>
      </div>
      <Link
        href={RUTA_REGISTRO}
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-mint px-5 text-sm font-semibold text-mint-ink transition hover:brightness-95"
      >
        Registrar mi empresa
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}

function MetricasRubro({ metricas }: { metricas: RubroPortada['metricas'] }) {
  return (
    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
      {metricas.map((m, i) => (
        <div
          key={m.etiqueta}
          className={cn(
            'rounded-card px-4 py-3.5 ring-1',
            i === 0 ? 'bg-cielo-claro/15 ring-cielo-claro/30' : 'bg-white/[0.04] ring-white/10',
          )}
        >
          <p className="text-xs text-white/70">{m.etiqueta}</p>
          <p className={cn('tabular mt-1 text-2xl font-bold tracking-tight', i === 0 ? 'text-mint' : 'text-white')}>
            {m.valor}
          </p>
        </div>
      ))}
    </div>
  );
}

function TablaRenglones({ renglones }: { renglones: RubroPortada['renglones'] }) {
  return (
    <div className="mt-6 overflow-hidden rounded-card ring-1 ring-white/10">
      {renglones.map((r, i) => (
        <div
          key={r.nombre}
          className={cn(
            'grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 bg-white/[0.03] px-4 py-3 sm:grid-cols-[1.4fr_1fr_auto_auto] sm:items-center',
            i > 0 && 'border-t border-white/10',
          )}
        >
          <p className="truncate text-sm font-medium text-white">{r.nombre}</p>
          <p className="order-3 text-xs text-white/65 sm:order-2 sm:text-sm">{r.presentacion}</p>
          <p className="tabular order-2 text-right text-sm font-semibold text-cielo-claro sm:order-3">{r.precio}</p>
          <p className="order-4 text-right text-xs text-white/75">{r.estado}</p>
        </div>
      ))}
    </div>
  );
}
