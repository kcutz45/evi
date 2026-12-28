/**
 * HojaNotificaciones.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las notificaciones en pantalla: al tocar una se despliega su
 *            resumen y, desde ahí, se va a resolverla.
 *
 * POR QUÉ EXISTE: Pedido del dueño (28-dic-2026): ver qué hay en cada aviso
 *            antes de salir de la pantalla en la que está.
 *
 * DEPENDE DE: hooks/useNotificaciones.ts, hooks/useDetalleAviso.ts
 * USADO EN:   components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRight, CheckCircle2, ChevronDown, ChevronRight, Volume2, VolumeX } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Hoja } from '@/components/ui/Hoja';
import { useDetalleAviso } from '@/hooks/useDetalleAviso';
import { useNotificaciones } from '@/hooks/useNotificaciones';
import type { TipoCalendario } from '@/lib/calendarioDia';
import { cn } from '@/lib/cn';
import type { TareaHoy } from '@/lib/panelHoy';
import { enCascada, ENTRA_PASO } from '../movimiento';

const FOCO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary';
const MAX_RENGLONES = 4;

function Resumen({ a, companyId, tipos, onIr }: { a: TareaHoy; companyId: string; tipos: TipoCalendario[]; onIr: () => void }) {
  const { data, isLoading, error } = useDetalleAviso(companyId, a.clave, tipos);
  const resto = data.length - MAX_RENGLONES;
  return (
    <div className={cn('flex flex-col gap-2 pb-4 pl-[1.375rem]', ENTRA_PASO)}>
      {isLoading && <p role="status" className="text-xs text-muted">Cargando…</p>}
      {!isLoading && error && <p role="alert" className="text-xs font-medium text-gold-ink">{error}</p>}
      {!isLoading && data.length > 0 && (
        <ul className="divide-y divide-line border-y border-line">
          {data.slice(0, MAX_RENGLONES).map((r) => (
            <li key={r.id}>
              <Link href={r.href} onClick={onIr} className={cn('flex min-h-12 items-center gap-2 py-2 hover:bg-light', FOCO)}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-dark">{r.titulo}</span>
                  <span className="tabular block truncate text-xs text-muted">{r.detalle}</span>
                </span>
                <ChevronRight size={15} className="flex-none text-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {resto > 0 && <p className="text-xs text-muted">Y {resto} más.</p>}
      <Link href={a.href} onClick={onIr} className={cn('inline-flex min-h-11 items-center justify-center gap-1.5 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft', FOCO)}>
        Ir a resolverlo <ArrowRight size={15} aria-hidden />
      </Link>
    </div>
  );
}

interface AvisoProps { a: TareaHoy; urgente: boolean; abierto: boolean; orden: number; companyId: string; tipos: TipoCalendario[]; onAlternar: () => void; onIr: () => void }

function Aviso({ a, urgente, abierto, orden, companyId, tipos, onAlternar, onIr }: AvisoProps) {
  return (
    <li className={enCascada(orden)}>
      <button type="button" aria-expanded={abierto} onClick={onAlternar} className={cn('flex min-h-14 w-full items-center gap-3 rounded-tile py-2 text-left', FOCO)}>
        <span aria-hidden className={cn('size-2.5 flex-none rounded-full', urgente ? 'bg-gold' : 'bg-primary/40')} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold leading-snug text-dark">{a.titulo}</span>
          <span className="block text-xs leading-snug text-muted">{a.detalle}</span>
        </span>
        <ChevronDown size={17} className={cn('flex-none text-muted transition-transform duration-200', abierto && 'rotate-180')} aria-hidden />
      </button>
      {abierto && <Resumen a={a} companyId={companyId} tipos={tipos} onIr={onIr} />}
    </li>
  );
}

function BotonSonido() {
  const { sonido, alternarSonido } = useNotificaciones();
  const Icono = sonido ? Volume2 : VolumeX;
  return (
    <button type="button" aria-pressed={sonido} onClick={alternarSonido}
      className={cn('inline-flex min-h-11 items-center gap-2 self-start rounded-tile text-xs font-medium text-muted hover:text-dark lg:min-h-9', FOCO)}>
      <Icono size={15} aria-hidden /> {sonido ? 'Con sonido' : 'Sin sonido'}
    </button>
  );
}

export function HojaNotificaciones() {
  const { avisos, abierta, cerrar } = useNotificaciones();
  const [clave, setClave] = useState<string | null>(null);
  if (!abierta) return null;
  const grupos = avisos?.grupos ?? [];
  return (
    <Hoja lateral titulo="Notificaciones" onCerrar={cerrar}>
      <BotonSonido />
      {grupos.length === 0 && <p className="flex items-center gap-2 text-sm text-dark"><CheckCircle2 size={17} className="text-mint-dark" aria-hidden /> Todo al día.</p>}
      {avisos && grupos.map((g) => (
        <section key={g.titulo} aria-label={g.titulo} className="flex flex-col">
          <h3 className="text-xs font-semibold text-muted">{g.titulo}</h3>
          <ul className="flex flex-col divide-y divide-line">
            {g.avisos.map((a, i) => (
              <Aviso key={a.clave} a={a} urgente={g.urgente} abierto={clave === a.clave} orden={i} companyId={avisos.companyId} tipos={avisos.tipos}
                onAlternar={() => setClave((c) => (c === a.clave ? null : a.clave))} onIr={cerrar} />
            ))}
          </ul>
        </section>
      ))}
    </Hoja>
  );
}
