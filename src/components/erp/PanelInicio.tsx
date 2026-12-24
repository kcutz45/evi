/**
 * PanelInicio.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Panel principal del ERP con 6 bloques limpios: Cifras de
 *            hoy, Lo de hoy, Ventas del mes, Lo más vendido hoy, Recibido
 *            hoy y Dinero disponible, con modo «Ajustar» por persona.
 *
 * POR QUÉ EXISTE: Ronda 17 (puntos 89–91, docs/PANEL_INVESTIGACION.md):
 *            quita la cuadrícula «Ir a», respeta permisos (null no se
 *            pinta) y en 375 px muestra la primera cifra sin desplazarse.
 *
 * DEPENDE DE: components/erp/panel/*, lib/panelGadgets.ts, lib/panelHoy.ts
 * USADO EN:   app/(erp)/panel/page.tsx, app/(erp)/muestra-panel/*
 * ---------------------------------------------------------------
 */
'use client';

import { Check, Eye, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { fechaLarga, horaGT } from '@/lib/dates';
import type { ClaveBloquePanel, PreferenciaPanel } from '@/lib/panelBloques';
import { alternarOculto, moverBloque, NOMBRE_BLOQUE, normalizarPreferencia } from '@/lib/panelGadgets';
import { tareasDeHoy, type PanelHoy } from '@/lib/panelHoy';
import type { Empresa } from '@/types/erp';
import { BloqueDineroPanel } from './panel/BloqueDineroPanel';
import { BloqueMasVendido } from './panel/BloqueMasVendido';
import { BloqueRecibidoHoy } from './panel/BloqueRecibidoHoy';
import { BloqueVentasMes } from './panel/BloqueVentasMes';
import { CifrasPanel } from './panel/CifrasPanel';
import { ErrorPanel, EsqueletoPanel } from './panel/EstadoPanel';
import type { ControlesAjusteBloque } from './panel/MarcoBloquePanel';
import { TareasDeHoy } from './panel/TareasDeHoy';

export interface EstadoResumen {
  data: PanelHoy | null;
  isLoading: boolean;
  error: string | null;
  recargar: () => void;
}

interface PanelInicioProps {
  empresa: Empresa;
  esDueno: boolean;
  pendientes: number | null;
  resumen: EstadoResumen;
  onCambiarPreferencia?: (p: PreferenciaPanel) => void;
}

function bloquesDisponibles(data: PanelHoy): ClaveBloquePanel[] {
  const tieneCifras = Boolean(data.ventas || data.dinero || data.recibido || data.tareas.deuda_total !== undefined);
  const lista: ClaveBloquePanel[] = [];
  if (tieneCifras) lista.push('cifras');
  lista.push('hoy');
  if (data.ventas) { lista.push('ventas_mes', 'mas_vendido'); }
  if (data.recibido) lista.push('recibido');
  if (data.dinero) lista.push('dinero');
  return lista;
}

function renderizarBloque(clave: ClaveBloquePanel, data: PanelHoy, pendientes: number | null, ajuste: ControlesAjusteBloque): ReactNode {
  if (clave === 'cifras') return <CifrasPanel data={data} ajuste={ajuste} />;
  if (clave === 'hoy') return <TareasDeHoy tareas={tareasDeHoy(data.tareas, horaGT)} pendientes={pendientes} ajuste={ajuste} />;
  if (clave === 'ventas_mes' && data.ventas) return <BloqueVentasMes ventas={data.ventas} fecha={data.fecha} ajuste={ajuste} />;
  if (clave === 'mas_vendido' && data.ventas) return <BloqueMasVendido top={data.ventas.top} ajuste={ajuste} />;
  if (clave === 'recibido' && data.recibido) return <BloqueRecibidoHoy recibido={data.recibido} ajuste={ajuste} />;
  if (clave === 'dinero' && data.dinero) return <BloqueDineroPanel dinero={data.dinero} ajuste={ajuste} />;
  return null;
}

function BarraOcultos({ ocultos, onMostrar }: { ocultos: ClaveBloquePanel[]; onMostrar: (k: ClaveBloquePanel) => void }) {
  if (ocultos.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-card bg-surface px-3 py-2 ring-1 ring-line">
      <span className="text-xs font-medium text-muted">Ocultos:</span>
      {ocultos.map((k) => (
        <button key={k} type="button" onClick={() => onMostrar(k)} aria-label={`Mostrar ${NOMBRE_BLOQUE[k]}`}
          className="inline-flex min-h-11 items-center gap-1 rounded-full bg-light px-3 text-xs font-medium text-dark ring-1 ring-line hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-8">
          <Eye size={13} aria-hidden /> {NOMBRE_BLOQUE[k]}
        </button>
      ))}
    </div>
  );
}

function CabeceraPanel({ fecha, ajustando, onAjustar, mostrarAjustar }: {
  fecha?: string; ajustando: boolean; onAjustar: () => void; mostrarAjustar: boolean;
}) {
  // Sin truncar: en 375 px la fecha baja a una segunda línea en vez de cortarse con «…».
  return (
    <header className="flex items-center justify-between gap-2">
      <h1 className="min-w-0 text-lg font-semibold leading-tight tracking-tight text-dark md:text-xl">
        Hoy{fecha && <span className="font-normal text-muted"> · {fechaLarga(fecha).toLowerCase()}</span>}
      </h1>
      {mostrarAjustar && (
        <button type="button" onClick={onAjustar} aria-pressed={ajustando}
          className={cn(
            'inline-flex min-h-11 flex-none items-center gap-1.5 rounded-tile px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-9 lg:min-h-0',
            ajustando ? 'bg-fuerte text-fuerte-ink hover:bg-fuerte-soft' : 'bg-surface text-dark ring-1 ring-line hover:bg-track',
          )}>
          {ajustando ? <><Check size={14} aria-hidden /> Listo</> : <><SlidersHorizontal size={14} aria-hidden /> Ajustar</>}
        </button>
      )}
    </header>
  );
}

function CuadriculaBloques({ data, pendientes, visibles, ajustando, pref, onActualizar }: {
  data: PanelHoy; pendientes: number | null; visibles: ClaveBloquePanel[]; ajustando: boolean;
  pref: PreferenciaPanel; onActualizar: (p: PreferenciaPanel) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {visibles.map((clave, i) => (
        <div key={clave} className={cn('min-w-0', clave === 'cifras' && 'lg:col-span-2')}>
          {renderizarBloque(clave, data, pendientes, {
            ajustando,
            puedeSubir: i > 0,
            puedeBajar: i < visibles.length - 1,
            onSubir: () => onActualizar(moverBloque(pref, clave, -1, visibles)),
            onBajar: () => onActualizar(moverBloque(pref, clave, 1, visibles)),
            onOcultar: () => onActualizar(alternarOculto(pref, clave)),
          })}
        </div>
      ))}
    </div>
  );
}

export function PanelInicio({ pendientes, resumen, onCambiarPreferencia }: PanelInicioProps) {
  const { data, isLoading, error, recargar } = resumen;
  const [ajustando, setAjustando] = useState(false);
  const [pref, setPref] = useState<PreferenciaPanel>(() => normalizarPreferencia(data?.preferencia));
  useEffect(() => { setPref(normalizarPreferencia(data?.preferencia)); }, [data?.preferencia]);

  const actualizar = (siguiente: PreferenciaPanel) => { setPref(siguiente); onCambiarPreferencia?.(siguiente); };
  const disponibles = data ? bloquesDisponibles(data) : [];
  const visibles = pref.orden.filter((k) => disponibles.includes(k) && !pref.ocultos.includes(k));
  const ocultos = pref.orden.filter((k) => disponibles.includes(k) && pref.ocultos.includes(k));

  return (
    <div className="flex flex-col gap-3">
      <CabeceraPanel fecha={data?.fecha} ajustando={ajustando} onAjustar={() => setAjustando((v) => !v)} mostrarAjustar={Boolean(data && !error)} />
      {error && <ErrorPanel mensaje={error} onReintentar={recargar} />}
      {!error && (isLoading || !data) && <EsqueletoPanel />}
      {!error && data && (
        <>
          {ajustando && <BarraOcultos ocultos={ocultos} onMostrar={(k) => actualizar(alternarOculto(pref, k))} />}
          <CuadriculaBloques data={data} pendientes={pendientes} visibles={visibles} ajustando={ajustando} pref={pref} onActualizar={actualizar} />
        </>
      )}
    </div>
  );
}
