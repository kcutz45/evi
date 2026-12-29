/**
 * loImportante.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los renglones de «Lo importante» del Dashboard:
 *            lo que debe, lo que le deben y lo que hay que atender.
 *
 * POR QUÉ EXISTE: Un cuadro de cuatro cifras iguales no decía qué mirar
 *            (dueño, 28-dic-2026). Aquí solo sale lo que tiene algo que decir.
 *
 * DEPENDE DE: lib/panelHoy.ts, lib/routes.ts
 * USADO EN:   components/erp/panel/LoImportante.tsx
 * ---------------------------------------------------------------
 */
import type { PanelHoy } from '@/lib/panelHoy';
import { RUTA_CLIENTES, RUTA_COMPRAS, RUTA_EN_CAMINO, RUTA_INVENTARIO, RUTA_POR_PAGAR } from '@/lib/routes';

export type ClaveImportante = 'pagar' | 'cobrar' | 'recibido' | 'atrasados' | 'llegan' | 'bajos';

export interface RenglonImportante {
  clave: ClaveImportante;
  titulo: string;
  detalle: string;
  // Un monto en quetzales o una cantidad de cosas.
  monto?: number;
  cantidad?: number;
  atender: boolean;
  href: string;
}

type Monto = (n: number) => string;
const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

function deDinero(data: PanelHoy, monto: Monto): RenglonImportante[] {
  const { tareas: t } = data;
  const lista: RenglonImportante[] = [];
  if (t.deuda_total) {
    const vencidas = t.pagos_vencidos ?? 0;
    const semana = t.pagos_semana_monto ?? 0;
    lista.push({ clave: 'pagar', titulo: 'Saldo por pagar', monto: t.deuda_total, atender: vencidas > 0, href: RUTA_POR_PAGAR,
      detalle: vencidas > 0 ? cuantos(vencidas, 'factura vencida', 'facturas vencidas') : semana > 0 ? `${monto(semana)} esta semana` : 'Nada esta semana' });
  }
  if (t.fiado_total) {
    const vencidos = t.cobros_vencidos ?? 0;
    lista.push({ clave: 'cobrar', titulo: 'Por cobrar', monto: t.fiado_total, atender: vencidos > 0, href: RUTA_CLIENTES,
      detalle: vencidos > 0 ? cuantos(vencidos, 'cliente con plazo vencido', 'clientes con plazo vencido') : 'Ningún plazo vencido' });
  }
  return lista;
}

function deMercaderia(data: PanelHoy): RenglonImportante[] {
  const { recibido: r, tareas: t } = data;
  const lista: RenglonImportante[] = [];
  if (t.pedidos_atrasados) lista.push({ clave: 'atrasados', titulo: 'Pedidos atrasados', detalle: 'Consulte al proveedor', cantidad: t.pedidos_atrasados, atender: true, href: RUTA_EN_CAMINO });
  if (t.pedidos_hoy) lista.push({ clave: 'llegan', titulo: 'Pedidos que llegan hoy', detalle: 'Prepare la bodega', cantidad: t.pedidos_hoy, atender: false, href: RUTA_EN_CAMINO });
  if (t.bajo_minimo) lista.push({ clave: 'bajos', titulo: 'Productos por agotarse', detalle: 'Bajo el mínimo', cantidad: t.bajo_minimo, atender: true, href: `${RUTA_INVENTARIO}?bajos=1` });
  if (r && r.cantidad > 0) lista.push({ clave: 'recibido', titulo: 'Recibido hoy', detalle: cuantos(r.cantidad, 'entrega', 'entregas'), monto: r.total, atender: false, href: RUTA_COMPRAS });
  return lista;
}

export const loImportante = (data: PanelHoy, monto: Monto): RenglonImportante[] => [...deDinero(data, monto), ...deMercaderia(data)];
