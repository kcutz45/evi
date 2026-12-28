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

import { Check, SlidersHorizontal } from 'lucide-react';
import { useState, type ReactNode } from 'react';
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

// En teléfono la campana va en el encabezado de todas las pantallas (MarcoErp).
function CabeceraPanel({ fecha, avisos, ajustando, onAjustar }: { fecha?: string; avisos: ReactNode; ajustando: boolean; onAjustar?: () => void }) {
  return (
    <header className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold leading-tight tracking-tight text-dark md:text-3xl">Dashboard</h1>
        {fecha && <p className="text-xs text-muted md:mt-0.5 md:text-sm">{fechaLarga(fecha)}</p>}
      </div>
      <div className="flex flex-none items-center gap-2">
        {avisos}
        <BotonNotificaciones className="hidden lg:grid" />
        {onAjustar && (
          <button type="button" onClick={onAjustar} aria-pressed={ajustando} aria-label="Ajustar el Dashboard"
            className={cn(
              'inline-flex min-h-11 flex-none items-center gap-1.5 rounded-tile px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-9 lg:min-h-0',
              ajustando ? 'bg-fuerte text-fuerte-ink hover:bg-fuerte-soft' : 'bg-surface text-dark ring-1 ring-line hover:bg-track',
            )}>
            {ajustando ? <><Check size={14} aria-hidden /> Listo</> : <><SlidersHorizontal size={14} aria-hidden /> <span className="hidden md:inline">Ajustar</span></>}
          </button>
        )}
      </div>
    </header>
  );
}

function Contenido({ datos, diseno, ajustando }: { datos: DatosWidgets; diseno: DisenoPanel; ajustando: boolean }) {
  const puede = useAccesoErp();
  const permitidos = widgetsPermitidos(datos, puede(RUTA_REPORTES_ERP));
  const visibles = diseno.lista.filter((w) => permitidos.includes(w.clave));
  const puestos = visibles.map((w) => w.clave);
  return (
    <>
      {visibles.length === 0 && !ajustando && <p className="rounded-sheet bg-surface px-6 py-10 text-center text-sm text-muted ring-1 ring-line">Su Dashboard está vacío. Use «Ajustar» para agregar lo que desea ver.</p>}
      <CuadriculaWidgets visibles={visibles} datos={datos} diseno={diseno} ajustando={ajustando} />
      {ajustando && <AgregarWidgets faltan={permitidos.filter((k) => !puestos.includes(k))} diseno={diseno} />}
    </>
  );
}

export function PanelInicio({ empresa, resumen, calendario }: PanelInicioProps) {
  const { data, isLoading, error, recargar } = resumen;
  const [ajustando, setAjustando] = useState(false);
  const diseno = useDisenoPanel(empresa.id);
  // Si ya hay algo en pantalla, una falla al refrescar no lo borra.
  const listo = Boolean(data) && !isLoading;
  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <CabeceraPanel fecha={data?.fecha} avisos={data && <EstadoCaja turno={tareasDeHoy(data.tareas, horaGT).find((t) => t.clave === 'turno')} />}
        ajustando={ajustando} onAjustar={listo ? () => setAjustando((v) => !v) : undefined} />
      {error && <ErrorPanel mensaje={error} onReintentar={recargar} />}
      {!error && !listo && <EsqueletoPanel lista={diseno.lista} />}
      {listo && data && <Contenido datos={{ companyId: empresa.id, data, calendario }} diseno={diseno} ajustando={ajustando} />}
    </div>
  );
}
