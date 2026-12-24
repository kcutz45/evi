/**
 * PanelVentasCaja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña «Registro de ventas» en /caja: KPIs, buscador
 *            por comprobante, cliente o NIT y filtros por período y
 *            estado, delegando la lista a ListaVentasHistorial.
 *
 * POR QUÉ EXISTE: Permite consultar el historial de ventas desde /caja
 *            sin etiquetas duplicadas en filtros y con controles
 *            táctiles cómodos en celular.
 *
 * DEPENDE DE: hooks/useHistorialVentas.ts, lib/historialCaja.ts,
 *             ListaVentasHistorial.tsx
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { Button } from '@/components/ui/Button';
import { useDesbordeDerecho } from '@/hooks/useDesbordeDerecho';
import { useHistorialVentas } from '@/hooks/useHistorialVentas';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import {
  filtrarVentasHistorial, resumenVentasHistorial, type FiltroEstadoVenta, type FiltroPeriodoVenta,
} from '@/lib/historialCaja';
import type { VentaTurno } from '@/lib/ventaSchemas';
import { ListaVentasHistorial } from './ListaVentasHistorial';

interface PanelVentasCajaProps {
  /** Supervisa la caja: ve sumas y todo el historial. El cajero solo su turno abierto (lo filtra la base). */
  verTotales: boolean;
  companyId: string;
  version: number;
  turnoAbiertoId: string | null;
  puedeAnular: boolean;
  onVerDetalle: (venta: VentaTurno, esTurnoAbierto: boolean) => void;
  onVerTicket: (venta: VentaTurno) => void;
  onAnular: (venta: VentaTurno) => void;
}

const PERIODOS: { id: FiltroPeriodoVenta; label: string }[] = [
  { id: 'hoy', label: 'Hoy' }, { id: '7d', label: '7 días' }, { id: 'mes', label: 'Mes' }, { id: 'todas', label: 'Todo el tiempo' },
];

const ESTADOS: { id: FiltroEstadoVenta; label: string }[] = [
  { id: 'todas', label: 'Todas las ventas' }, { id: 'confirmada', label: 'Confirmadas' }, { id: 'anulada', label: 'Anuladas' },
];

function KpisVentas({ confirmadas, anuladas, total }: { confirmadas: number; anuladas: number; total: number }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      <div className="rounded-tile bg-surface px-3 py-2.5 shadow-card ring-1 ring-line md:rounded-card md:px-4 md:py-3">
        <p className="text-xs font-medium text-muted">Ventas confirmadas</p>
        <p className="tabular mt-0.5 text-lg font-semibold text-dark md:text-xl">{confirmadas}</p>
      </div>
      <div className="rounded-tile bg-surface px-3 py-2.5 shadow-card ring-1 ring-line md:rounded-card md:px-4 md:py-3">
        <p className="text-xs font-medium text-muted">Anuladas</p>
        <p className="tabular mt-0.5 text-lg font-semibold text-dark md:text-xl">{anuladas}</p>
      </div>
      <div className="col-span-2 rounded-tile bg-surface px-3 py-2.5 shadow-card ring-1 ring-line sm:col-span-1 md:rounded-card md:px-4 md:py-3">
        <p className="text-xs font-medium text-muted">Total vendido</p>
        <p className="tabular mt-0.5 text-lg font-semibold text-mint-dark md:text-xl">{formatCurrency(total)}</p>
      </div>
    </div>
  );
}

function FiltrosVentas({ consulta, periodo, estado, onConsulta, onPeriodo, onEstado }: {
  consulta: string; periodo: FiltroPeriodoVenta; estado: FiltroEstadoVenta;
  onConsulta: (t: string) => void; onPeriodo: (p: FiltroPeriodoVenta) => void; onEstado: (e: FiltroEstadoVenta) => void;
}) {
  const chipsRef = useRef<HTMLDivElement>(null);
  const { hayMas, revisar } = useDesbordeDerecho(chipsRef, `${periodo}|${estado}`);
  // Solo mueve la fila de lado (no la página), como en SemanaPedidos.
  useEffect(() => {
    const fila = chipsRef.current;
    const chip = fila?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (fila && chip && (chip.offsetLeft < fila.scrollLeft || chip.offsetLeft + chip.offsetWidth > fila.scrollLeft + fila.clientWidth)) {
      fila.scrollLeft = chip.offsetLeft - fila.offsetLeft;
    }
  }, [periodo, estado]);
  const pill = (activo: boolean) => cn('min-h-11 rounded-tile px-3 text-xs font-medium transition-colors lg:min-h-9 lg:px-2.5',
    activo ? 'bg-fuerte text-fuerte-ink' : 'bg-light text-muted ring-1 ring-line hover:bg-track hover:text-dark');
  return (
    <div className="flex flex-col gap-2 rounded-card bg-surface p-3 shadow-card ring-1 ring-line xl:flex-row xl:items-center">
      <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-tile bg-light px-3 ring-1 ring-line focus-within:ring-2 focus-within:ring-fuerte lg:min-h-10">
        <Search size={15} className="text-muted" aria-hidden />
        <input value={consulta} onChange={(e) => onConsulta(e.target.value)} placeholder="Buscá V-…, cliente, NIT o pago"
          aria-label="Buscar en registro de ventas" className="min-w-0 flex-1 bg-transparent text-sm text-dark outline-none placeholder:text-muted" />
        {consulta && (
          <button type="button" aria-label="Limpiar búsqueda" onClick={() => onConsulta('')} className="grid size-11 place-items-center text-muted hover:text-dark lg:size-8">
            <X size={14} aria-hidden />
          </button>
        )}
      </label>
      <div className={cn('relative', hayMas && 'after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-8 after:bg-gradient-to-r after:from-transparent after:to-surface')}>
        <div ref={chipsRef} onScroll={revisar} className="sin-barra flex snap-x flex-nowrap items-center gap-1.5 overflow-x-auto py-0.5 [&_button]:shrink-0 [&_button]:snap-start [&_button]:whitespace-nowrap">
          {PERIODOS.map((p) => <button key={p.id} type="button" aria-pressed={periodo === p.id} onClick={() => onPeriodo(p.id)} className={pill(periodo === p.id)}>{p.label}</button>)}
          <span className="mx-0.5 h-5 w-px shrink-0 bg-line" aria-hidden />
          {ESTADOS.map((e) => <button key={e.id} type="button" aria-pressed={estado === e.id} onClick={() => onEstado(e.id)} className={pill(estado === e.id)}>{e.label}</button>)}
        </div>
      </div>
    </div>
  );
}

export function PanelVentasCaja({
  companyId, version, verTotales, turnoAbiertoId, puedeAnular, onVerDetalle, onVerTicket, onAnular,
}: PanelVentasCajaProps) {
  const { data: ventas, isLoading, error, recargar, cortado, limite } = useHistorialVentas(companyId, version);
  const [consulta, setConsulta] = useState('');
  const [periodo, setPeriodo] = useState<FiltroPeriodoVenta>(verTotales ? 'mes' : 'todas');
  const [estado, setEstado] = useState<FiltroEstadoVenta>('todas');
  const filtradas = useMemo(() => filtrarVentasHistorial(ventas, { consulta, periodo, estado }), [ventas, consulta, periodo, estado]);
  const kpis = useMemo(() => resumenVentasHistorial(filtradas), [filtradas]);

  if (isLoading && ventas.length === 0) return <EsqueletoLista />;
  if (error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center text-gold-ink">
        <p className="font-semibold">{error}</p><Button variant="soft" onClick={recargar}>Reintentar</Button>
      </div>
    );
  }
  return (
    <section aria-label="Registro histórico de ventas" className="flex flex-col gap-3">
      {verTotales ? <KpisVentas confirmadas={kpis.confirmadas} anuladas={kpis.anuladas} total={kpis.totalConfirmado} /> : (
        <p className="rounded-tile bg-light px-3.5 py-2 text-xs font-medium text-muted ring-1 ring-line">
          Aquí ves las ventas que registraste vos en el turno abierto (todas, si el turno lo abriste vos). El historial completo lo revisa el gerente o el dueño.
        </p>
      )}
      {verTotales && cortado && (
        <p role="status" className="rounded-tile bg-gold-soft px-3.5 py-2 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/20">
          Se muestran las últimas {limite} ventas; los totales de «Mes» y «Todo el tiempo» pueden ser mayores.
        </p>
      )}
      <FiltrosVentas consulta={consulta} periodo={periodo} estado={estado} onConsulta={setConsulta} onPeriodo={setPeriodo} onEstado={setEstado} />
      <ListaVentasHistorial filtradas={filtradas} periodo={periodo} turnoAbiertoId={turnoAbiertoId} puedeAnular={puedeAnular}
        onTodos={() => setPeriodo('todas')} onVerDetalle={onVerDetalle} onVerTicket={onVerTicket} onAnular={onAnular} />
    </section>
  );
}
