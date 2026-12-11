/**
 * ContenidoTurno.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña «Turno actual» de Caja: si no hay turno, invita a
 *            abrir la caja; si hay, muestra las acciones (cobrar abono,
 *            gestión de efectivo, cerrar), el resumen y las ventas.
 *
 * POR QUÉ EXISTE: Salió de PantallaCaja.tsx para que no pase de 200
 *            líneas. «Cobrar abono» solo se muestra a quien puede
 *            cobrar (cobro.registrar, 38_fiado_clientes.sql), para que
 *            nadie toque un botón que después le diga que no puede.
 *
 * DEPENDE DE: Button, ResumenTurno, ListaVentasTurno, ModalesCaja (tipo)
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeftRight, HandCoins, Lock, LockOpen } from 'lucide-react';
import type { RefObject } from 'react';
import { Button } from '@/components/ui/Button';
import type { TurnoCaja } from '@/lib/ventaSchemas';
import { ListaVentasTurno } from './ListaVentasTurno';
import type { HojaCaja } from './ModalesCaja';
import { ResumenTurno } from './ResumenTurno';

interface ContenidoTurnoProps {
  turno: TurnoCaja | null;
  listaRef: RefObject<HTMLElement>;
  puedeAnular: boolean;
  puedeCobrar: boolean;
  onHoja: (h: HojaCaja) => void;
}

function CajaCerrada({ onAbrir }: { onAbrir: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3.5 rounded-card bg-surface px-6 py-12 text-center shadow-card ring-1 ring-line">
      <span className="grid size-12 place-items-center rounded-tile bg-track text-dark"><LockOpen size={22} strokeWidth={1.75} aria-hidden /></span>
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-dark">Abrir caja para iniciar operaciones</h2>
        <p className="mt-1 max-w-md text-sm font-normal text-muted">Registrá el efectivo inicial del turno. Al finalizar la jornada se realizará el arqueo de cierre.</p>
      </div>
      <Button variant="primary" size="lg" icon={<LockOpen size={17} strokeWidth={1.75} aria-hidden />} onClick={onAbrir}>Abrir caja</Button>
    </div>
  );
}

const ACCION_TURNO =
  'inline-flex min-h-11 flex-col items-center justify-center gap-1 rounded-tile bg-surface px-2 py-2 text-center text-xs font-medium leading-tight text-dark ring-1 ring-line transition-colors hover:bg-track sm:flex-row sm:gap-2 sm:px-3.5 sm:py-0 sm:text-sm md:h-10 md:min-h-0';

export function ContenidoTurno({ turno, listaRef, puedeAnular, puedeCobrar, onHoja }: ContenidoTurnoProps) {
  if (!turno) return <CajaCerrada onAbrir={() => onHoja({ tipo: 'abrir' })} />;
  return (
    <>
      <div className={puedeCobrar ? 'grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center' : 'grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center'}>
        {puedeCobrar && (
          <button type="button" className={ACCION_TURNO} onClick={() => onHoja({ tipo: 'abono' })}>
            <HandCoins size={16} aria-hidden />
            <span>Cobrar abono</span>
          </button>
        )}
        <button type="button" className={ACCION_TURNO} onClick={() => onHoja({ tipo: 'movimiento' })}>
          <ArrowLeftRight size={16} aria-hidden />
          <span>Gestión de efectivo</span>
        </button>
        <button type="button" className={ACCION_TURNO} onClick={() => onHoja({ tipo: 'cerrar' })}>
          <Lock size={16} aria-hidden />
          <span>Cerrar caja</span>
        </button>
      </div>
      <ResumenTurno detalle={turno.detalle} />
      <ListaVentasTurno ref={listaRef} ventas={turno.lista} puedeAnular={puedeAnular}
        onVerTicket={(venta) => onHoja({ tipo: 'ticket', venta })}
        onAnular={(venta) => onHoja({ tipo: 'anular', venta })} />
    </>
  );
}
