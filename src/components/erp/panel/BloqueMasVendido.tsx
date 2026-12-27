/**
 * BloqueMasVendido.tsx
 *
 * PROPÓSITO:  Los cinco productos que más dinero dejaron hoy.
 * POR QUÉ EXISTE: Dice qué se está moviendo; se ve en barras, círculo o lista.
 * DEPENDE DE: graficas/Reparto.tsx, MarcoBloquePanel.tsx, lib/panelHoy.ts
 * USADO EN:   components/erp/PanelInicio.tsx
 */
'use client';

import { useFormaWidget } from '@/hooks/useFormaWidget';
import { cantidadConUnidad, type VentasHoy } from '@/lib/panelHoy';
import { RUTA_REPORTE_VENTAS } from '@/lib/routes';
import { Reparto } from '../graficas/Reparto';
import { MarcoBloquePanel, type ControlesAjusteBloque } from './MarcoBloquePanel';

const MAXIMO = 5;

export function BloqueMasVendido({ top, ajuste }: { top: VentasHoy['top']; ajuste?: ControlesAjusteBloque }) {
  const forma = useFormaWidget('mas_vendido', ['barras', 'circulo', 'lista']);
  const partes = top.slice(0, MAXIMO).map((t) => ({ id: t.producto, nombre: t.producto, detalle: cantidadConUnidad(t.unidades, t.unidad), monto: t.total }));
  return (
    <MarcoBloquePanel titulo="Lo más vendido" detalle="Productos con más venta hoy" nombreAccesible="Lo más vendido hoy" enlace={{ href: RUTA_REPORTE_VENTAS }} ajuste={ajuste} forma={forma}>
      {partes.length === 0 ? <p className="text-sm text-muted">Todavía no hay ventas hoy.</p> : <Reparto partes={partes} forma={forma.forma} />}
    </MarcoBloquePanel>
  );
}
