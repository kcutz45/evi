/**
 * notasCredito.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuándo avisar de una nota de crédito que el proveedor debe, y con qué texto.
 *
 * POR QUÉ EXISTE: El plazo es corto y la nota casi nunca llega el mismo día (docs/ESTUDIO_FALTANTES_POR_RUBRO.md, paso 2).
 *
 * DEPENDE DE: lib/dates.ts, lib/calendarioPedidos.ts, lib/panelHoy.ts
 * USADO EN:   hooks/useNotificaciones.ts, hooks/useDetalleAviso.ts, components/erp/compras/faltantes/FaltantesProveedor.tsx
 * ---------------------------------------------------------------
 */
import { sumarDias } from '@/lib/calendarioPedidos';
import { fechaCorta } from '@/lib/dates';
import type { RenglonAviso } from '@/lib/detalleAvisos';
import { formatCurrency } from '@/lib/formatCurrency';
import type { TareaHoy } from '@/lib/panelHoy';
import { rutaCuentaProveedor } from '@/lib/routes';
import type { NotaPendiente } from '@/types/faltantes';

export const CLAVE_NOTAS = 'notas-credito';
// Se avisa un mes antes del plazo; los últimos diez días es urgente.
const AVISAR_DIAS = 30;
const URGENTE_DIAS = 10;

/** «Plazo: 12 ene» o «Plazo vencido el 12 ene». */
export const textoPlazo = (n: NotaPendiente, hoy: string) => (n.limite < hoy ? `Plazo vencido el ${fechaCorta(n.limite, hoy)}` : `Plazo: ${fechaCorta(n.limite, hoy)}`);

export const notasPorAvisar = (notas: NotaPendiente[], hoy: string): NotaPendiente[] =>
  notas.filter((n) => !n.noLaDara && n.limite <= sumarDias(hoy, AVISAR_DIAS)).sort((a, b) => a.limite.localeCompare(b.limite));

export function tareaDeNotas(notas: NotaPendiente[], hoy: string): TareaHoy[] {
  const lista = notasPorAvisar(notas, hoy);
  const primera = lista[0];
  if (!primera) return [];
  return [{
    clave: CLAVE_NOTAS, titulo: `${lista.length} ${lista.length === 1 ? 'nota de crédito pendiente' : 'notas de crédito pendientes'}`,
    detalle: `Solicítela a ${primera.proveedor}. ${textoPlazo(primera, hoy)}.`, href: rutaCuentaProveedor(primera.proveedorId),
    tono: primera.limite <= sumarDias(hoy, URGENTE_DIAS) ? 'aviso' : 'normal',
  }];
}

export const renglonesDeNotas = (notas: NotaPendiente[], hoy: string): RenglonAviso[] => notasPorAvisar(notas, hoy).map((n) => ({
  id: n.id, titulo: n.proveedor, href: rutaCuentaProveedor(n.proveedorId),
  detalle: [formatCurrency(n.monto), n.factura && `Factura ${n.factura}`, textoPlazo(n, hoy)].filter(Boolean).join(' · '),
}));
