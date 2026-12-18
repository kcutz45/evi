/**
 * PanelFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El panel de arriba de la ficha del producto: existencia,
 *            costo, precio y ganancia por unidad; valor de la existencia
 *            y ganancia esperada; y las ventas del intervalo elegido
 *            (ganancia total, cobrada y por cobrar).
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) un panel sencillo con
 *            lo que necesita saber de un artículo, con selector de
 *            intervalo y en lenguaje formal.
 *
 * DEPENDE DE: FranjaNumeros.tsx, Segmentado.tsx, ui/Input.tsx, lib/fichaCosto.ts, lib/fichaResumen.ts
 * USADO EN:   app/(erp)/productos/[id]/page.tsx
 * ---------------------------------------------------------------
 */
import type { ReactNode } from 'react';
import { Input } from '@/components/ui/Input';
import type { CifraFranja } from '@/lib/cifrasDetalle';
import { cn } from '@/lib/cn';
import { cifrasConCosto } from '@/lib/fichaCosto';
import { cuentasFicha, OPCIONES_PERIODO, type PeriodoFicha, type Rango } from '@/lib/fichaResumen';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentaciones } from '@/lib/inventario';
import type { VentasProducto } from '@/services/erp/reporteService';
import type { FichaProducto } from '@/types/precios';
import { FranjaNumeros } from '../../FranjaNumeros';
import { Segmentado } from '../../Segmentado';

interface Ventas {
  data: VentasProducto | null;
  isLoading: boolean;
  error: string | null;
  periodo: PeriodoFicha;
  cambiarPeriodo: (p: PeriodoFicha) => void;
  propio: Rango;
  cambiarPropio: (r: Rango) => void;
}

const VACIAS: VentasProducto = { total: 0, costo: 0, unidades: 0, ventas: 0, cobrado: { total: 0, costo: 0 }, porCobrar: { total: 0, costo: 0 } };
const porcentaje = (ganancia: number, total: number) => (total > 0 ? ` (${Math.round((ganancia / total) * 1000) / 10}%)` : '');

function cifrasExistencia(f: FichaProducto): CifraFranja[] {
  const c = cuentasFicha(f);
  return [
    { texto: 'Valor de la existencia al costo', valor: f.costo.promedio > 0 ? formatCurrency(c.valorCosto) : '—', nota: f.costo.promedio > 0 ? undefined : 'Falta el costo' },
    { texto: 'Valor de la existencia a precio público', valor: c.valorVenta === null ? '—' : formatCurrency(c.valorVenta), nota: c.valorVenta === null ? 'Falta el precio' : undefined },
    c.gananciaEsperada === null
      ? { texto: 'Ganancia esperada', valor: '—', tono: 'apagado', nota: 'Falta el costo o el precio' }
      : { texto: 'Ganancia esperada', valor: formatCurrency(c.gananciaEsperada), tono: c.gananciaEsperada > 0 ? 'favor' : 'atender', nota: 'Al vender toda la existencia a precio público' },
  ];
}

function cifrasVentas(v: Ventas, f: FichaProducto): CifraFranja[] {
  if (v.isLoading && !v.data) return [{ texto: 'Ventas', valor: 'Cargando…', tono: 'apagado' }];
  if (v.error) return [{ texto: 'Ventas', valor: '—', tono: 'atender', nota: v.error }];
  const d = v.data ?? VACIAS;
  const total = d.total - d.costo;
  const cobrada = d.cobrado.total - d.cobrado.costo;
  const pendiente = d.porCobrar.total - d.porCobrar.costo;
  return [
    { texto: 'Ventas', valor: formatCurrency(d.total), nota: d.ventas === 0 ? 'Sin ventas en el intervalo' : `${enPresentaciones(d.unidades, f.producto)} en ${d.ventas} venta${d.ventas === 1 ? '' : 's'}` },
    { texto: 'Costo de lo vendido', valor: formatCurrency(d.costo) },
    { texto: 'Ganancia total', valor: `${formatCurrency(total)}${porcentaje(total, d.total)}`, tono: d.total === 0 ? 'apagado' : total > 0 ? 'favor' : 'atender' },
    { texto: 'Ganancia cobrada', valor: formatCurrency(cobrada), tono: cobrada > 0 ? 'favor' : 'apagado', nota: pendiente !== 0 ? `Por cobrar: ${formatCurrency(pendiente)} (ventas al crédito)` : 'Todo cobrado' },
  ];
}

function Intervalo({ ventas }: { ventas: Ventas }) {
  const { propio, cambiarPropio } = ventas;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <Segmentado etiqueta="Intervalo" opciones={OPCIONES_PERIODO} valor={ventas.periodo} onCambiar={ventas.cambiarPeriodo} />
      {ventas.periodo === 'fechas' && (
        <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
          <Input type="date" label="Desde" value={propio.desde} max={propio.hasta} onChange={(e) => e.target.value && cambiarPropio({ ...propio, desde: e.target.value })} />
          <Input type="date" label="Hasta" value={propio.hasta} min={propio.desde} onChange={(e) => e.target.value && cambiarPropio({ ...propio, hasta: e.target.value })} />
        </div>
      )}
    </div>
  );
}

// «Actualizando» avisa que las cifras viejas siguen en pantalla mientras llegan las del intervalo nuevo.
function Bloque({ titulo, actualizando = false, children }: { titulo: string; actualizando?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2" aria-busy={actualizando}>
      <h2 className="flex items-center gap-2 text-sm font-semibold text-dark">
        {titulo}
        <span role="status" className="text-xs font-normal text-muted">{actualizando ? 'Actualizando…' : ''}</span>
      </h2>
      {children}
    </div>
  );
}

export function PanelFicha({ ficha, ventas }: { ficha: FichaProducto; ventas: Ventas }) {
  return (
    <section aria-label="Resumen del producto" className="flex flex-col gap-4 rounded-card bg-surface p-4 ring-1 ring-line md:p-5">
      <Bloque titulo="Por unidad"><FranjaNumeros cifras={cifrasConCosto(ficha)} etiqueta="Por unidad" /></Bloque>
      <Bloque titulo="Existencia valorada"><FranjaNumeros cifras={cifrasExistencia(ficha)} etiqueta="Existencia valorada" /></Bloque>
      <Bloque titulo="Ventas y ganancias" actualizando={ventas.isLoading && ventas.data !== null}>
        <Intervalo ventas={ventas} />
        <div className={cn('transition-opacity', ventas.isLoading && ventas.data && 'opacity-50')}>
          <FranjaNumeros cifras={cifrasVentas(ventas, ficha)} etiqueta="Ventas y ganancias" />
        </div>
      </Bloque>
    </section>
  );
}
