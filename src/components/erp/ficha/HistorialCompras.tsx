/**
 * HistorialCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuánto y cuántas veces se compró en un intervalo, en qué fechas y qué productos.
 *
 * POR QUÉ EXISTE: El cliente y el proveedor muestran lo mismo: solo cambia de dónde vienen las compras.
 *
 * DEPENDE DE: lib/historialCompras.ts, IntervaloFicha, GraficaPeriodo, ListaHistorial, ProductosPrincipales
 * USADO EN:   ComprasCliente.tsx, ComprasProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ShoppingBag } from 'lucide-react';
import type { PeriodoElegido } from '@/hooks/usePeriodoFicha';
import type { CifraFranja } from '@/lib/cifrasDetalle';
import { cn } from '@/lib/cn';
import { fechaConAnio } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { comprasPorDia, productosDeCompras, totalesCompras } from '@/lib/historialCompras';
import type { CompraHistorial } from '@/types/historialCompras';
import { EstadoErp } from '../EstadoErp';
import { GraficaPeriodo } from './GraficaPeriodo';
import { IntervaloFicha } from './IntervaloFicha';
import { FranjaNumeros } from '../FranjaNumeros';
import { VacioErp } from '../VacioErp';
import { ListaHistorial } from './ListaHistorial';
import { ProductosPrincipales } from './ProductosPrincipales';

function cifras(compras: CompraHistorial[]): CifraFranja[] {
  const t = totalesCompras(compras);
  return [
    { texto: 'Comprado', valor: formatCurrency(t.total), nota: t.pendiente > 0 ? `Por cobrar: ${formatCurrency(t.pendiente)}` : undefined },
    { texto: 'Compras', valor: String(t.compras) },
    { texto: 'Promedio por compra', valor: formatCurrency(t.promedio) },
    { texto: 'Última compra', valor: t.ultima ? fechaConAnio(t.ultima) : '—' },
  ];
}

export interface HistorialComprasProps {
  // La carga y el intervalo juntos (hooks/useComprasCliente.ts, useComprasProveedor.ts).
  c: PeriodoElegido & { data: CompraHistorial[] | null; isLoading: boolean; error: string | null; recargar: () => void };
  tituloProductos: string;
  // «con IVA incluido», si hace falta aclararlo.
  nota?: string;
}

export function HistorialCompras({ c, tituloProductos, nota }: HistorialComprasProps) {
  const compras = c.data;
  return (
    <div className="flex flex-col gap-4">
      <IntervaloFicha v={c} />
      {nota && <p className="-mt-2 text-xs text-muted">{nota}</p>}
      {c.error ? <EstadoErp tipo="error" titulo="No fue posible cargar las compras" mensaje={c.error} onReintentar={c.recargar} />
        : !compras ? <EstadoErp tipo="cargando" />
          : compras.length === 0 && !c.isLoading ? <VacioErp Icon={ShoppingBag} mensaje="Sin compras en este intervalo." />
            : (
              // Al cambiar el intervalo quedan las cifras anteriores, atenuadas, hasta que llegan las nuevas.
              <div aria-busy={c.isLoading} className={cn('flex flex-col gap-4 transition-opacity', c.isLoading && 'opacity-50')}>
                <FranjaNumeros cifras={cifras(compras)} etiqueta="Compras" />
                <GraficaPeriodo que="Compras" dias={comprasPorDia(compras)} desde={c.desde} hasta={c.hasta} />
                <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                  <ListaHistorial compras={compras} />
                  <ProductosPrincipales titulo={tituloProductos} productos={productosDeCompras(compras)} />
                </div>
              </div>
            )}
    </div>
  );
}
