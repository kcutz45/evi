/**
 * PintarWidget.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Elige qué se pinta en cada widget según su clave y tamaño, y
 *            cuáles puede tener esta persona.
 *
 * POR QUÉ EXISTE: Un permiso que falta llega como null desde la base: ese
 *            widget ni se pinta ni se ofrece.
 *
 * DEPENDE DE: lib/widgetsPanel.ts, lib/panelHoy.ts, ../*
 * USADO EN:   ./CuadriculaWidgets.tsx, components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Boxes } from 'lucide-react';
import dynamic from 'next/dynamic';
import type { CalendarioDia } from '@/hooks/useCalendarioDia';
import type { ClaveImportante } from '@/lib/loImportante';
import type { PanelHoy } from '@/lib/panelHoy';
import { RUTA_INVENTARIO } from '@/lib/routes';
import { CLAVES_WIDGET, esReporte, type ClaveWidget, type WidgetPuesto } from '@/lib/widgetsPanel';
import { BloqueMasVendido } from '../BloqueMasVendido';
import { BloqueRecibidoHoy } from '../BloqueRecibidoHoy';
import { BloqueVentasMes } from '../BloqueVentasMes';
import { BloqueCalendario } from '../calendario/BloqueCalendario';
import { LoImportante } from '../LoImportante';
import { TarjetaChica } from './TarjetaChica';
import { WidgetBancos, WidgetCaja, WidgetPorCobrar, WidgetPorPagar } from './WidgetsDinero';
import { WidgetVentasHoy } from './WidgetVentasHoy';

const WidgetReporte = dynamic(() => import('./WidgetReporte').then((m) => m.WidgetReporte), {
  loading: () => <div className="h-full min-h-28 animate-pulse rounded-sheet bg-track" />,
});

export interface DatosWidgets { companyId: string; data: PanelHoy; calendario?: CalendarioDia }

export function widgetsPermitidos({ data, calendario }: DatosWidgets, veReportes: boolean): ClaveWidget[] {
  const { ventas, dinero, recibido, tareas: t } = data;
  const reglas: Partial<Record<ClaveWidget, boolean>> = {
    ventas_hoy: Boolean(ventas), ventas_mes: Boolean(ventas), mas_vendido: Boolean(ventas),
    calendario: Boolean(calendario?.tipos.length), por_agotarse: t.bajo_minimo !== undefined, recibido: Boolean(recibido),
    caja: Boolean(dinero), bancos: Boolean(dinero), por_pagar: t.deuda_total !== undefined, por_cobrar: t.fiado_total !== undefined,
  };
  return CLAVES_WIDGET.filter((k) => (esReporte(k) ? veReportes : reglas[k] ?? true));
}

// Lo que ya tiene su propio widget no se repite en «Lo importante».
const REPETIDOS: Partial<Record<ClaveWidget, ClaveImportante>> = { por_pagar: 'pagar', por_cobrar: 'cobrar', por_agotarse: 'bajos', recibido: 'recibido' };

function PorAgotarse({ n }: { n: number }) {
  return <TarjetaChica titulo="Por agotarse" valor={String(n)} detalle={n === 0 ? 'Existencias sobre el mínimo' : 'Bajo el mínimo'} atender={n > 0} Icon={Boxes} href={`${RUTA_INVENTARIO}?bajos=1`} />;
}

export function PintarWidget({ w, puestos, datos }: { w: WidgetPuesto; puestos: ClaveWidget[]; datos: DatosWidgets }) {
  const { data, calendario, companyId } = datos;
  const { ventas, dinero, recibido, tareas } = data;
  if (esReporte(w.clave)) return <WidgetReporte companyId={companyId} w={w} />;
  switch (w.clave) {
    case 'ventas_hoy': return ventas && <WidgetVentasHoy ventas={ventas} conCobros={tareas.fiado_total !== undefined} tamano={w.tamano} />;
    case 'importante': return <LoImportante data={data} tamano={w.tamano} sin={puestos.flatMap((p) => REPETIDOS[p] ?? [])} />;
    case 'calendario': return calendario ? <BloqueCalendario c={calendario} tamano={w.tamano} /> : null;
    case 'mas_vendido': return ventas && <BloqueMasVendido top={ventas.top} tamano={w.tamano} />;
    case 'por_agotarse': return <PorAgotarse n={tareas.bajo_minimo ?? 0} />;
    case 'recibido': return recibido ? <BloqueRecibidoHoy recibido={recibido} tamano={w.tamano} /> : null;
    case 'caja': return dinero ? <WidgetCaja dinero={dinero} tamano={w.tamano} /> : null;
    case 'bancos': return dinero ? <WidgetBancos dinero={dinero} tamano={w.tamano} /> : null;
    case 'por_pagar': return <WidgetPorPagar t={tareas} tamano={w.tamano} />;
    case 'por_cobrar': return <WidgetPorCobrar t={tareas} tamano={w.tamano} />;
    case 'ventas_mes': return ventas && <BloqueVentasMes ventas={ventas} fecha={data.fecha} tamano={w.tamano} />;
    default: return null;
  }
}
