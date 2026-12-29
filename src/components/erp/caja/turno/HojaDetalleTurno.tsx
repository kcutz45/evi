/**
 * HojaDetalleTurno.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana emergente para inspeccionar un arqueo aprobado
 *            (`status = 'cuadrada'`): resumen esperado/contado/diferencia,
 *            desglose de billetes y monedas, movimientos manuales de
 *            efectivo y listado de ventas con acceso a reimprimir ticket.
 *
 * POR QUÉ EXISTE: Evita que los arqueos aprobados «desaparezcan» tras
 *            cuadrarse y permite auditar cada jornada desde /caja.
 *
 * DEPENDE DE: Hoja, Button, hooks/useHistorialTurnos.ts,
 *             lib/historialCaja.ts, lib/movimientoCaja.ts, lib/dates.ts
 * USADO EN:   components/erp/caja/turno/ModalesCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { Loader2, Printer } from 'lucide-react';
import { VacioErp } from '@/components/erp/VacioErp';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { useDetalleTurno } from '@/hooks/useHistorialTurnos';
import { cn } from '@/lib/cn';
import { diaDeMarcaGT, horaGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { aVentaTurno, etiquetaMovimientoCaja, filasConteoTurno } from '@/lib/historialCaja';
import { estadoDiferenciaCaja } from '@/lib/movimientoCaja';
import type { VentaTurno } from '@/lib/ventaSchemas';
import type { ConteoTurnoDetalle, MovimientoTurnoDetalle, TurnoAprobado, VentaHistorial } from '@/types/historialCaja';

interface HojaDetalleTurnoProps {
  companyId: string;
  turno: TurnoAprobado;
  onVerTicket: (venta: VentaTurno) => void;
  onCerrar: () => void;
}

const TIPO_CONTEO: Record<ConteoTurnoDetalle['tipo'], string> = {
  apertura: 'Conteo de apertura',
  parcial: 'Arqueo parcial',
  cierre: 'Conteo de cierre',
};

function ResumenArqueo({ turno }: { turno: TurnoAprobado }) {
  const est = estadoDiferenciaCaja(turno.diferencia);
  return (
    <div className="flex flex-col gap-2 rounded-tile bg-light p-3.5 text-left ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted">
          Aprobado {diaDeMarcaGT(turno.revisadoEn).toLowerCase()} · {horaGT(turno.revisadoEn)}
        </span>
        <span className={cn('tabular rounded-full px-2.5 py-0.5 text-xs font-medium',
          est.tono === 'mint' ? 'bg-mint-soft text-mint-dark' : 'bg-gold-soft text-gold-ink')}>
          {est.etiqueta}
        </span>
      </div>
      <dl className="grid grid-cols-3 gap-2 border-t border-line pt-2 text-xs">
        <div><dt className="text-muted">Fondo inicial</dt><dd className="tabular font-semibold text-dark">{formatCurrency(turno.fondoInicial)}</dd></div>
        <div><dt className="text-muted">Esperado</dt><dd className="tabular font-semibold text-dark">{formatCurrency(turno.esperado)}</dd></div>
        <div><dt className="text-muted">Contado</dt><dd className="tabular font-semibold text-dark">{formatCurrency(turno.contado)}</dd></div>
      </dl>
    </div>
  );
}

function BloqueConteos({ conteos }: { conteos: ConteoTurnoDetalle[] }) {
  return (
    <section className="flex flex-col gap-2 text-left">
      <h3 className="text-xs font-medium uppercase tracking-wide text-muted">Conteos registrados</h3>
      {conteos.map((c) => {
        const filas = filasConteoTurno(c.denominaciones);
        return (
          <div key={c.id} className="rounded-tile bg-light p-3 ring-1 ring-line">
            <div className="flex items-baseline justify-between gap-2 text-xs font-semibold text-dark">
              <span>{TIPO_CONTEO[c.tipo]} · {horaGT(c.contadoEn)}</span>
              <span><CifraTabla monto={c.total} /></span>
            </div>
            {filas.length > 0 && (
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                {filas.map((f) => `${f.piezas}× ${f.etiqueta}`).join(' · ')}
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}

function BloqueMovimientos({ movimientos }: { movimientos: MovimientoTurnoDetalle[] }) {
  return (
    <section className="flex flex-col gap-1.5 text-left">
      <h3 className="text-xs font-medium uppercase tracking-wide text-muted">Gestión de efectivo</h3>
      {movimientos.length === 0 ? (
        <VacioErp compacto mensaje="Sin movimientos manuales en este turno." className="ring-1 ring-line" />
      ) : (
        <ul className="divide-y divide-line rounded-tile bg-light px-3 text-xs ring-1 ring-line">
          {movimientos.map((m) => (
            <li key={m.id} className="flex items-baseline justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="font-semibold text-dark">{etiquetaMovimientoCaja(m.tipo)}</span>
                <span className="text-muted"> · {m.motivo}</span>
              </span>
              <span className="shrink-0 font-semibold text-dark"><CifraTabla monto={m.monto} /></span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function BloqueVentas({ ventas, onVerTicket }: { ventas: VentaHistorial[]; onVerTicket: (v: VentaTurno) => void }) {
  return (
    <section className="flex flex-col gap-1.5 text-left">
      <h3 className="text-xs font-medium uppercase tracking-wide text-muted">Ventas del turno ({ventas.length})</h3>
      {ventas.length === 0 ? (
        <VacioErp compacto mensaje="No hubo ventas en este turno." className="ring-1 ring-line" />
      ) : (
        <ul className="divide-y divide-line rounded-tile bg-light px-3 text-xs ring-1 ring-line">
          {ventas.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <span className={cn('tabular font-semibold text-dark', v.estado === 'anulada' && 'line-through opacity-60')}>
                  {v.numero ?? 'Sin número'}
                </span>
                <span className="ml-2 text-muted">{v.clienteNombre}</span>
                {v.estado === 'anulada' && <span className="ml-2 rounded-full bg-gold-soft px-2 py-0.5 text-xs text-gold-ink">Anulada</span>}
              </div>
              <div className="flex items-center gap-2">
                <span className={cn('tabular font-semibold text-dark', v.estado === 'anulada' && 'line-through opacity-60')}>
                  {formatCurrency(v.total)}
                </span>
                <button type="button" onClick={() => onVerTicket(aVentaTurno(v))}
                  className="inline-flex min-h-11 items-center gap-1 rounded-tile bg-surface px-3 text-xs font-medium text-dark ring-1 ring-line hover:bg-track lg:min-h-8 md:px-2">
                  <Printer size={12} aria-hidden /> Ticket
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function HojaDetalleTurno({ companyId, turno, onVerTicket, onCerrar }: HojaDetalleTurnoProps) {
  const { data, isLoading, error, recargar } = useDetalleTurno(companyId, turno);
  const subtitulo = `${diaDeMarcaGT(turno.cerradoEn)} · ${horaGT(turno.abiertoEn)} – ${horaGT(turno.cerradoEn)}`;
  return (
    <Hoja tamano="medio" titulo="Detalle de arqueo aprobado" subtitulo={subtitulo} onCerrar={onCerrar}>
      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
          <Loader2 size={18} className="animate-spin" aria-hidden />
          <span>Cargando arqueo, movimientos y ventas…</span>
        </div>
      )}
      {!isLoading && error && (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-tile bg-gold-soft px-4 py-6 text-center text-gold-ink ring-1 ring-gold-dark/20">
          <p className="text-sm font-medium">{error}</p>
          <Button variant="soft" onClick={recargar}>Reintentar</Button>
        </div>
      )}
      {!isLoading && !error && data && (
        <div className="flex flex-col gap-3.5">
          <ResumenArqueo turno={data.turno} />
          <BloqueConteos conteos={data.conteos} />
          <BloqueMovimientos movimientos={data.movimientos} />
          <BloqueVentas ventas={data.ventas} onVerTicket={onVerTicket} />
        </div>
      )}
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex justify-end border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
        <Button variant="primary" onClick={onCerrar} autoFocus>Cerrar</Button>
      </div>
    </Hoja>
  );
}
