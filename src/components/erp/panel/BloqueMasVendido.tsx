/**
 * BloqueMasVendido.tsx
 *
 * PROPÓSITO:  Los cinco productos que más dinero dejaron hoy.
 * POR QUÉ EXISTE: Dice qué se está moviendo; se ve en barras, círculo o lista.
 * DEPENDE DE: graficas/Reparto.tsx, MarcoBloquePanel.tsx, lib/panelHoy.ts
 * USADO EN:   ./widgets/PintarWidget.tsx
 */
'use client';

import { Trophy } from 'lucide-react';
import { FORMAS, useFormaWidget } from '@/hooks/useFormaWidget';
import { cantidadConUnidad, type VentasHoy } from '@/lib/panelHoy';
import { RUTA_REPORTE_VENTAS } from '@/lib/routes';
import type { TamanoWidget } from '@/lib/widgetsPanel';
import { Reparto } from '../graficas/Reparto';
import { MarcoBloquePanel } from './MarcoBloquePanel';
import { TarjetaChica } from './widgets/TarjetaChica';

const MAXIMO = 5;

export function BloqueMasVendido({ top, tamano }: { top: VentasHoy['top']; tamano: TamanoWidget }) {
  const { forma } = useFormaWidget('mas_vendido', FORMAS.mas_vendido);
  const partes = top.slice(0, MAXIMO).map((t) => ({ id: t.producto, nombre: t.producto, detalle: cantidadConUnidad(t.unidades, t.unidad), monto: t.total }));
  const [primero] = partes;
  if (tamano === 'chico') return <TarjetaChica titulo="Lo más vendido hoy" esNombre valor={primero?.nombre ?? 'Sin ventas'} detalle={primero?.detalle ?? 'Todavía no hay ventas hoy'} Icon={Trophy} href={RUTA_REPORTE_VENTAS} />;
  return (
    <MarcoBloquePanel titulo="Lo más vendido" detalle="Productos con más venta hoy" nombreAccesible="Lo más vendido hoy" enlace={{ href: RUTA_REPORTE_VENTAS }}>
      {partes.length === 0 ? <p className="text-sm text-muted">Todavía no hay ventas hoy.</p> : <Reparto partes={partes} forma={forma} />}
    </MarcoBloquePanel>
  );
}
