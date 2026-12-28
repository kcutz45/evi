/**
 * PanelInicio.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Dashboard del ERP: una cuadrícula de widgets que cada persona
 *            acomoda, agranda, quita o agrega con «Ajustar».
 *
 * POR QUÉ EXISTE: El dueño quiere que cada quien diseñe lo que ve, distinto
 *            en teléfono y en computadora (28-dic-2026). Respeta permisos:
 *            lo que el rol no ve ni se pinta ni se ofrece.
 *
 * DEPENDE DE: components/erp/panel/widgets/*, hooks/useDisenoPanel.ts, lib/panelHoy.ts
 * USADO EN:   app/(erp)/panel/page.tsx, app/(erp)/muestra-panel/*
 * ---------------------------------------------------------------
 */
'use client';

import { Check, SlidersHorizontal, Undo2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import type { CalendarioDia } from '@/hooks/useCalendarioDia';
import { useDisenoPanel, type DisenoPanel } from '@/hooks/useDisenoPanel';
import { cn } from '@/lib/cn';
import { fechaLarga, horaGT } from '@/lib/dates';
import { tareasDeHoy, type PanelHoy } from '@/lib/panelHoy';
import { RUTA_REPORTES_ERP } from '@/lib/routes';
import type { Empresa } from '@/types/erp';
import { BotonNotificaciones } from './notificaciones/BotonNotificaciones';
import { EstadoCaja } from './panel/EstadoCaja';
import { ErrorPanel, EsqueletoPanel } from './panel/EstadoPanel';
import { AgregarWidgets } from './panel/widgets/AgregarWidgets';
import { CuadriculaWidgets } from './panel/widgets/CuadriculaWidgets';
import { widgetsPermitidos, type DatosWidgets } from './panel/widgets/PintarWidget';

export interface EstadoResumen {
  data: PanelHoy | null;
  isLoading: boolean;
  error: string | null;
  recargar: () => void;
}

interface PanelInicioProps {
  empresa: Empresa;
  esDueno: boolean;
  pendientes?: number | null;
  resumen: EstadoResumen;
  calendario?: CalendarioDia;
}

const BOTON = 'inline-flex min-h-11 flex-none items-center gap-1.5 rounded-tile px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-9 lg:min-h-0';
const CLARO = 'bg-surface text-dark ring-1 ring-line hover:bg-track';

// «Deshacer» regresa el último cambio; «Cancelar», todos.
function BotonesAjuste({ diseno }: { diseno: DisenoPanel }) {
  if (!diseno.ajustando) {
    return (
      <button type="button" onClick={diseno.empezar} aria-label="Ajustar el Dashboard" className={cn(BOTON, CLARO)}>
        <SlidersHorizontal size={14} aria-hidden /> <span className="hidden md:inline">Ajustar</span>
      </button>
    );
  }
  return (
    <>
      <button type="button" onClick={diseno.deshacer} disabled={!diseno.puedeDeshacer} aria-label="Deshacer el último cambio" title="Deshacer" className={cn(BOTON, CLARO, 'min-w-11 justify-center disabled:opacity-40')}>
        <Undo2 size={16} aria-hidden /> <span className="hidden md:inline">Deshacer</span>
      </button>
      <button type="button" onClick={diseno.cancelar} className={cn(BOTON, CLARO)}>Cancelar</button>
      <button type="button" onClick={diseno.terminar} className={cn(BOTON, 'bg-fuerte text-fuerte-ink hover:bg-fuerte-soft')}><Check size={14} aria-hidden /> Listo</button>
    </>
  );
}

// En teléfono la campana va en el encabezado de todas las pantallas (MarcoErp).
function CabeceraPanel({ fecha, avisos, diseno, listo }: { fecha?: string; avisos: ReactNode; diseno: DisenoPanel; listo: boolean }) {
  const { ajustando } = diseno;
  // Al ajustar queda fija arriba: los botones siempre a la mano, sin volver al inicio.
  return (
    <header className={cn('flex items-center justify-between gap-2', ajustando && 'sticky -top-3 z-20 -mx-3 bg-light px-3 py-2 md:-top-5 md:-mx-5 md:px-5 lg:-top-6 lg:-mx-6 lg:px-6 xl:-mx-8 xl:px-8')}>
      <div className="min-w-0">
        <h1 className="text-xl font-semibold leading-tight tracking-tight text-dark md:text-3xl">Dashboard</h1>
        {fecha && <p className="text-xs text-muted md:mt-0.5 md:text-sm">{ajustando ? 'Agregue, mueva, agrande o quite' : fechaLarga(fecha)}</p>}
      </div>
      <div className="flex flex-none items-center gap-2">
        {!ajustando && avisos}
        {!ajustando && <BotonNotificaciones className="hidden lg:grid" />}
        {listo && <BotonesAjuste diseno={diseno} />}
      </div>
    </header>
  );
}

function Contenido({ datos, diseno }: { datos: DatosWidgets; diseno: DisenoPanel }) {
  const { ajustando } = diseno;
  const puede = useAccesoErp();
  const permitidos = widgetsPermitidos(datos, puede(RUTA_REPORTES_ERP));
  const visibles = diseno.lista.filter((w) => permitidos.includes(w.clave));
  const puestos = visibles.map((w) => w.clave);
  return (
    <>
      {visibles.length === 0 && !ajustando && <p className="rounded-sheet bg-surface px-6 py-10 text-center text-sm text-muted ring-1 ring-line">Su Dashboard está vacío. Use «Ajustar» para agregar lo que desea ver.</p>}
      {ajustando && <AgregarWidgets faltan={permitidos.filter((k) => !puestos.includes(k))} puestos={puestos} datos={datos} diseno={diseno} />}
      <CuadriculaWidgets visibles={visibles} datos={datos} diseno={diseno} />
    </>
  );
}

export function PanelInicio({ empresa, resumen, calendario }: PanelInicioProps) {
  const { data, isLoading, error, recargar } = resumen;
  const diseno = useDisenoPanel(empresa.id);
  // Si ya hay algo en pantalla, una falla al refrescar no lo borra.
  const listo = Boolean(data) && !isLoading;
  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <CabeceraPanel fecha={data?.fecha} avisos={data && <EstadoCaja turno={tareasDeHoy(data.tareas, horaGT).find((t) => t.clave === 'turno')} />}
        diseno={diseno} listo={listo} />
      {error && <ErrorPanel mensaje={error} onReintentar={recargar} />}
      {!error && !listo && <EsqueletoPanel lista={diseno.lista} />}
      {listo && data && <Contenido datos={{ companyId: empresa.id, data, calendario }} diseno={diseno} />}
    </div>
  );
}
