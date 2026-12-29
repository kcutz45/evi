/**
 * ModalesCaja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Concentra las ventanas modales de /caja (abrir turno,
 *            gestión de efectivo, cierre a ciegas, ticket 80 mm,
 *            detalle de venta/arqueo y anulación) sin superposiciones.
 *
 * POR QUÉ EXISTE: Mantiene PantallaCaja.tsx legible y por debajo del
 *            límite de 200 líneas (EVI_SPEC §2.2).
 *
 * DEPENDE DE: HojaAbrirCaja, HojaMovimientoCaja, HojaCerrarCaja,
 *             HojaAnularVenta, HojaTicketVenta, HojaDetalleVenta,
 *             HojaDetalleTurno
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import type { MovimientoCajaValido } from '@/lib/movimientoCaja';
import type { EmpresaTicket } from '@/lib/ticketImpresion';
import type { CierreCaja, TurnoCaja, VentaTurno } from '@/lib/ventaSchemas';
import type { TurnoAprobado } from '@/types/historialCaja';
import type { Conteo } from '@/types/ventas';
import { HojaImpresora } from '../../impresion/HojaImpresora';
import { HojaAbrirCaja } from './HojaAbrirCaja';
import { HojaAnularVenta } from './HojaAnularVenta';
import { HojaCerrarCaja } from './HojaCerrarCaja';
import { HojaDetalleTurno } from './HojaDetalleTurno';
import { HojaDetalleVenta } from './HojaDetalleVenta';
import { HojaElegirAbono } from './HojaElegirAbono';
import { HojaMovimientoCaja } from './HojaMovimientoCaja';
import { HojaTicketVenta } from './HojaTicketVenta';

export type HojaCaja =
  | { tipo: 'abrir' }
  | { tipo: 'movimiento' }
  | { tipo: 'abono' }
  | { tipo: 'cerrar' }
  | { tipo: 'impresora' }
  | { tipo: 'ticket'; venta: VentaTurno }
  | { tipo: 'anular'; venta: VentaTurno }
  | { tipo: 'detalleVenta'; venta: VentaTurno; esTurnoAbierto: boolean }
  | { tipo: 'detalleTurno'; turno: TurnoAprobado }
  | null;

interface ModalesCajaProps {
  hoja: HojaCaja;
  companyId: string;
  nombreCaja: string;
  cuentaId: string;
  sinFondos: boolean;
  empresa: EmpresaTicket;
  turno: TurnoCaja | null;
  puedeAnular: boolean;
  ocupado: boolean;
  errorAccion: string | null;
  onAbrir: (conteo: Conteo) => Promise<boolean>;
  onMoverEfectivo: (mov: MovimientoCajaValido) => Promise<boolean>;
  onCerrarCaja: (conteo: Conteo) => Promise<CierreCaja | null>;
  onAnularVenta: (ventaId: string, motivo: string) => Promise<boolean>;
  onElegirAbono: (clienteId: string) => void;
  onCambiarHoja: (hoja: HojaCaja) => void;
  onCerrarHoja: () => void;
}

export function ModalesCaja(p: ModalesCajaProps) {
  if (!p.hoja) return null;
  if (p.hoja.tipo === 'impresora') return <HojaImpresora onCerrar={p.onCerrarHoja} />;
  if (p.hoja.tipo === 'abrir' && !p.turno) {
    return <HojaAbrirCaja nombreCaja={p.nombreCaja} abriendo={p.ocupado} error={p.errorAccion} onAbrir={p.onAbrir} onCerrar={p.onCerrarHoja} />;
  }
  if (p.hoja.tipo === 'movimiento' && p.turno) {
    return <HojaMovimientoCaja guardando={p.ocupado} errorServidor={p.errorAccion} sinFondosEn={p.sinFondos ? p.cuentaId : null} onGuardar={p.onMoverEfectivo} onCerrar={p.onCerrarHoja} />;
  }
  if (p.hoja.tipo === 'abono' && p.turno) {
    return <HojaElegirAbono companyId={p.companyId} onElegir={(id) => { p.onCerrarHoja(); p.onElegirAbono(id); }} onCerrar={p.onCerrarHoja} />;
  }
  if (p.hoja.tipo === 'cerrar') {
    return <HojaCerrarCaja nombreCaja={p.nombreCaja} cerrando={p.ocupado} error={p.errorAccion} onCerrarCaja={p.onCerrarCaja} onCerrar={p.onCerrarHoja} />;
  }
  if (p.hoja.tipo === 'ticket') {
    return <HojaTicketVenta key={p.hoja.venta.id} companyId={p.companyId} venta={p.hoja.venta} empresa={p.empresa} onCerrar={p.onCerrarHoja} />;
  }
  if (p.hoja.tipo === 'anular') {
    return <HojaAnularVenta key={p.hoja.venta.id} venta={p.hoja.venta} anulando={p.ocupado} errorServidor={p.errorAccion} onAnular={p.onAnularVenta} onCerrar={p.onCerrarHoja} />;
  }
  if (p.hoja.tipo === 'detalleVenta') {
    const { venta, esTurnoAbierto } = p.hoja;
    return (
      <HojaDetalleVenta key={venta.id} companyId={p.companyId} venta={venta} empresa={p.empresa}
        puedeAnularAhora={p.puedeAnular && esTurnoAbierto}
        onImprimir={() => p.onCambiarHoja({ tipo: 'ticket', venta })}
        onAnular={() => p.onCambiarHoja({ tipo: 'anular', venta })}
        onCerrar={p.onCerrarHoja} />
    );
  }
  if (p.hoja.tipo === 'detalleTurno') {
    return <HojaDetalleTurno key={p.hoja.turno.id} companyId={p.companyId} turno={p.hoja.turno} onVerTicket={(venta) => p.onCambiarHoja({ tipo: 'ticket', venta })} onCerrar={p.onCerrarHoja} />;
  }
  return null;
}
