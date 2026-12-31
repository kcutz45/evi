/**
 * HojaEmpleado.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los pagos y adelantos de un empleado; tocar uno abre su recibo.
 *
 * POR QUÉ EXISTE: Para responder «¿qué le he pagado?» sin buscar en Gastos.
 *
 * DEPENDE DE: hooks/useSueldos.ts, ../CifraTabla.tsx, lib/sueldos.ts
 * USADO EN:   ./VentanasSueldos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { usePagosEmpleado } from '@/hooks/useSueldos';
import { cn } from '@/lib/cn';
import { fechaCorta } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { textoForma, tituloPago } from '@/lib/sueldos';
import type { Empleado, PagoSueldo } from '@/types/sueldos';
import { CifraTabla } from '../CifraTabla';

interface HojaEmpleadoProps {
  companyId: string;
  e: Empleado;
  hoy: string;
  onEditar: () => void;
  onAdelanto: () => void;
  onRecibo: (p: PagoSueldo) => void;
  onCerrar: () => void;
}

function Pago({ p, hoy, onVer }: { p: PagoSueldo; hoy: string; onVer: () => void }) {
  return (
    <button type="button" onClick={onVer} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
      <span className="min-w-0 flex-1">
        <span className={cn('block break-words text-sm font-medium text-dark', p.anulado && 'text-muted line-through')}>{tituloPago(p, hoy)}</span>
        <span className="block text-xs text-muted">{[p.anulado ? 'Anulado' : null, fechaCorta(p.fecha, hoy), p.cuenta, p.recibido ? 'Recibido' : null].filter(Boolean).join(' · ')}</span>
      </span>
      <span className={cn('w-28 flex-none text-sm font-semibold text-dark', p.anulado && 'text-muted line-through')}><CifraTabla monto={p.total} /></span>
    </button>
  );
}

export function HojaEmpleado({ companyId, e, hoy, onEditar, onAdelanto, onRecibo, onCerrar }: HojaEmpleadoProps) {
  const pagos = usePagosEmpleado(companyId, e.id);
  const detalle = [e.puesto, e.sueldo ? `${formatCurrency(e.sueldo.monto)} ${textoForma(e.forma)}` : null].filter(Boolean).join(' · ');
  return (
    <Hoja lateral titulo={e.nombre} subtitulo={detalle} onCerrar={onCerrar}>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="soft" onClick={onAdelanto}>Dar adelanto</Button>
        <Button variant="soft" onClick={onEditar}>Editar</Button>
      </div>
      {e.sueldo && e.sueldo.adelanto > 0 && <p className="tabular rounded-tile bg-light px-3.5 py-2.5 text-sm text-dark ring-1 ring-line">Adelanto por descontar: <b>{formatCurrency(e.sueldo.adelanto)}</b></p>}
      <section className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold text-dark">Pagos</h3>
        {pagos.isLoading && <p className="py-3 text-sm text-muted">Cargando…</p>}
        {pagos.error && <div className="flex items-center justify-between gap-2 text-sm text-gold-ink"><span role="alert">{pagos.error}</span><Button variant="soft" onClick={pagos.recargar}>Reintentar</Button></div>}
        {!pagos.isLoading && !pagos.error && pagos.data.length === 0 && <p className="py-3 text-sm text-muted">No hay pagos registrados.</p>}
        <ul className="divide-y divide-line">{pagos.data.map((p) => <li key={p.id}><Pago p={p} hoy={hoy} onVer={() => onRecibo(p)} /></li>)}</ul>
      </section>
    </Hoja>
  );
}
