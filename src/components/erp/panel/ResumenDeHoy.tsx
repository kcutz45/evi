/**
 * ResumenDeHoy.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Arma la parte de arriba del Panel: qué hay que hacer hoy y,
 *            si el rol ve reportes, las ventas de hoy y del mes. Tiene
 *            su estado de carga y de error propio.
 *
 * POR QUÉ EXISTE: Si el resumen falla (por ejemplo, el SQL 43 aún no se
 *            corrió), los accesos a los módulos de abajo siguen sirviendo.
 *
 * DEPENDE DE: lib/panelHoy.ts, lib/dates.ts, components/erp/panel/*
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { horaGT } from '@/lib/dates';
import { tareasDeHoy, type PanelHoy } from '@/lib/panelHoy';
import { TareasDeHoy } from './TareasDeHoy';
import { VentasDeHoy } from './VentasDeHoy';

export interface EstadoResumen {
  data: PanelHoy | null;
  isLoading: boolean;
  error: string | null;
  recargar: () => void;
}

interface ResumenDeHoyProps {
  resumen: EstadoResumen;
  pendientes: number | null;
}

export function ResumenDeHoy({ resumen, pendientes }: ResumenDeHoyProps) {
  const { data, isLoading, error, recargar } = resumen;
  if (error) {
    return (
      <div role="alert" className="flex flex-col items-start gap-2 rounded-card bg-surface p-4 ring-1 ring-line md:p-5">
        <p className="text-sm font-semibold text-dark">No pudimos armar el resumen de hoy</p>
        <p className="text-xs font-normal text-muted">{error}</p>
        <Button type="button" variant="soft" onClick={recargar}>Reintentar</Button>
      </div>
    );
  }
  if (isLoading || !data) {
    return (
      <p role="status" className="flex items-center gap-2 rounded-card bg-surface p-4 text-sm font-normal text-muted ring-1 ring-line md:p-5">
        <Loader2 size={16} className="animate-spin" aria-hidden /> Armando el resumen de hoy…
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <TareasDeHoy tareas={tareasDeHoy(data.tareas, horaGT)} pendientes={pendientes} />
      {data.ventas && <VentasDeHoy ventas={data.ventas} hoy={data.fecha} />}
    </div>
  );
}
